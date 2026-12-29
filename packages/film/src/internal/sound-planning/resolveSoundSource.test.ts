import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type {
  IAutoMovieEnvironmentRoomFace,
  IAutoMovieProductionReader,
  IAutoMovieProductionSoundPlan,
} from "@automovie/interface";

import { mixFilm } from "../film-sound/mixFilm";
import { mixProductionSound } from "../sound-rendering/mixProductionSound";
import { preparePlaceAcoustics } from "../sound-rooms/preparePlaceAcoustics";
import { prepareProductionSoundSampler } from "./prepareProductionSoundSampler";
import { resolveSoundSource } from "./resolveSoundSource";

describe("resolveSoundSource (#8847) and preparePlaceAcoustics transmissionBands (#8846)", (): void => {
  test("derives body, site and region places relative to listener, honors explicit place override with zero sampling and handles multi-actor & spreadMeters", (): void => {
    let bodyCalls: number = 0;
    const sampler: resolveSoundSource.ISampler = {
      listenerAt: () => ({
        position: { x: 0, y: 1.6, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      }),
      bodyAt: (path, frame) => {
        ++bodyCalls;
        if (path[0] === "missing") return null;
        if (path[0] === "chorus") {
          return {
            candidates: [
              { id: "a1", position: { x: -2, y: 1.6, z: -4 } },
              { id: "a2", position: { x: 4, y: 1.6, z: -4 } },
            ],
            room: "hall",
          };
        }
        return {
          candidates: [
            { id: "hero", position: { x: frame * 0.5, y: 1.6, z: -3 } },
          ],
          room: "hall",
        };
      },
      siteAt: (path) =>
        path.join("/") === "door/latch"
          ? { position: { x: 2, y: 1.6, z: -2 }, room: "foyer" }
          : null,
      regionAt: (path) =>
        path[0] === "fountain"
          ? { center: { x: 0, y: 1.6, z: -0.1 }, room: "court" }
          : null,
    };

    // 1. Explicit place overrides source with ZERO source sampling work.
    const explicitPlace = {
      keys: [{ frame: 0, position: { x: 5, y: 0, z: -1 } }],
      referenceMeters: 2,
    } as const;
    const overridden = resolveSoundSource({
      path: "$input.plan.dialogue[0]",
      startFrame: 0,
      endFrame: 24,
      explicitPlace,
      explicitRoom: "custom-room",
      source: { type: "body", path: ["hero"], referenceMeters: 1 },
      sampler,
    });
    assert.equal(bodyCalls, 0);
    assert.equal(overridden.place, explicitPlace);
    assert.equal(overridden.room, "custom-room");
    assert.deepEqual(overridden.warnings, []);

    // 2. Moving body source derives start & end listener-relative keys and room.
    const moving = resolveSoundSource({
      path: "$input.plan.dialogue[1]",
      startFrame: 0,
      endFrame: 10,
      source: { type: "body", path: ["hero"], referenceMeters: 1.5 },
      sampler,
    });
    assert.equal(bodyCalls, 2);
    assert.deepEqual(moving.place, {
      keys: [
        { frame: 0, position: { x: 0, y: 0, z: -3 } },
        { frame: 9, position: { x: 4.5, y: 0, z: -3 } },
      ],
      referenceMeters: 1.5,
    });
    assert.equal(moving.room, "hall");
    assert.deepEqual(moving.warnings, []);

    // 3. Multi-actor speaker: actor: "middle" averages candidates; omitted actor warns once and takes first.
    const mid = resolveSoundSource({
      path: "$input.plan.dialogue[2]",
      startFrame: 0,
      endFrame: 1,
      source: { type: "body", path: ["chorus"], actor: "middle" },
      sampler,
    });
    assert.deepEqual(mid.place?.keys[0]?.position, { x: 1, y: 0, z: -4 });
    assert.deepEqual(mid.warnings, []);

    const ambig = resolveSoundSource({
      path: "$input.plan.dialogue[3]",
      startFrame: 0,
      endFrame: 1,
      source: { type: "body", path: ["chorus"] },
      sampler,
    });
    assert.deepEqual(ambig.place?.keys[0]?.position, { x: -2, y: 0, z: -4 });
    assert.equal(ambig.warnings.length, 1);
    assert.match(ambig.warnings[0]!.reason, /2 actors/u);

    // 4. Site and region with spreadMeters (does not collapse below spreadMeters / 2 = 2.0 m).
    const site = resolveSoundSource({
      path: "$input.plan.cues[0]",
      startFrame: 0,
      endFrame: 1,
      source: { type: "site", path: ["door", "latch"] },
      sampler,
    });
    assert.deepEqual(site.place?.keys[0]?.position, { x: 2, y: 0, z: -2 });
    assert.equal(site.room, "foyer");

    const region = resolveSoundSource({
      path: "$input.plan.cues[1]",
      startFrame: 0,
      endFrame: 1,
      source: { type: "region", path: ["fountain"], spreadMeters: 4 },
      sampler,
    });
    assert.deepEqual(region.place?.keys[0]?.position, { x: 0, y: 0, z: -2 });
    assert.equal(region.room, "court");

    // 5. Missing body warns cleanly without throwing.
    const missing = resolveSoundSource({
      path: "$input.plan.dialogue[4]",
      startFrame: 0,
      endFrame: 1,
      source: { type: "body", path: ["missing"] },
      sampler,
    });
    assert.equal(missing.place, undefined);
    assert.equal(missing.warnings.length, 1);
  });

  test("mixProductionSound consumes line/cue source bindings and preparePlaceAcoustics differentiates open door, closed door and solid wall transmissionBands (#8846, #8847)", (): void => {
    const boxFaces = (
      x0: number,
      x1: number,
      opening?: IAutoMovieEnvironmentRoomFace["openings"][number],
    ): IAutoMovieEnvironmentRoomFace[] => [
      {
        id: "floor",
        kind: "floor",
        outline: [
          { x: x0, y: 0, z: 0 },
          { x: x0, y: 0, z: 4 },
          { x: x1, y: 0, z: 4 },
          { x: x1, y: 0, z: 0 },
        ],
        holes: [],
        openings: [],
        normal: { x: 0, y: 1, z: 0 },
        material: null,
        behind: null,
      },
      {
        id: "ceil",
        kind: "ceiling",
        outline: [
          { x: x0, y: 3, z: 0 },
          { x: x1, y: 3, z: 0 },
          { x: x1, y: 3, z: 4 },
          { x: x0, y: 3, z: 4 },
        ],
        holes: [],
        openings: [],
        normal: { x: 0, y: -1, z: 0 },
        material: null,
        behind: null,
      },
      {
        id: "west",
        kind: "wall",
        outline: [
          { x: x0, y: 0, z: 0 },
          { x: x0, y: 3, z: 0 },
          { x: x0, y: 3, z: 4 },
          { x: x0, y: 0, z: 4 },
        ],
        holes: [],
        openings: [],
        normal: { x: 1, y: 0, z: 0 },
        material: null,
        behind: null,
      },
      {
        id: "east",
        kind: "wall",
        outline: [
          { x: x1, y: 0, z: 0 },
          { x: x1, y: 0, z: 4 },
          { x: x1, y: 3, z: 4 },
          { x: x1, y: 3, z: 0 },
        ],
        holes: [],
        openings: opening ? [opening] : [],
        normal: { x: -1, y: 0, z: 0 },
        material: null,
        behind: null,
      },
      {
        id: "north",
        kind: "wall",
        outline: [
          { x: x0, y: 0, z: 0 },
          { x: x1, y: 0, z: 0 },
          { x: x1, y: 3, z: 0 },
          { x: x0, y: 3, z: 0 },
        ],
        holes: [],
        openings: [],
        normal: { x: 0, y: 0, z: 1 },
        material: null,
        behind: null,
      },
      {
        id: "south",
        kind: "wall",
        outline: [
          { x: x0, y: 0, z: 4 },
          { x: x0, y: 3, z: 4 },
          { x: x1, y: 3, z: 4 },
          { x: x1, y: 0, z: 4 },
        ],
        holes: [],
        openings: [],
        normal: { x: 0, y: 0, z: -1 },
        material: null,
        behind: null,
      },
    ];

    const env = {
      id: "rooms",
      key: "k-rooms",
      placements: [],
      spaces: [
        { id: "room-a", path: ["room-a"] as readonly [string, ...string[]], surfaces: [] },
        { id: "room-b", path: ["room-b"] as readonly [string, ...string[]], surfaces: [] },
      ],
    };

    const doorOutline = [
      { x: 4, y: 0, z: 1 },
      { x: 4, y: 2, z: 1 },
      { x: 4, y: 2, z: 2 },
      { x: 4, y: 0, z: 2 },
    ];
    const openHandle = preparePlaceAcoustics(env, (id) =>
      id === "room-a"
        ? boxFaces(0, 4, { id: "d1", to: "room-b", placement: null, outline: doorOutline, fill: [] })
        : boxFaces(4, 8),
    )!;
    const closedHandle = preparePlaceAcoustics(env, (id) =>
      id === "room-a"
        ? boxFaces(0, 4, {
            id: "d1",
            to: "room-b",
            placement: "door-leaf",
            outline: doorOutline,
            fill: [{ area: 2, material: null }],
          })
        : boxFaces(4, 8),
    )!;
    const wallHandle = preparePlaceAcoustics(env, (id) =>
      id === "room-a" ? boxFaces(0, 4) : boxFaces(4, 8),
    )!;

    const rOpen = openHandle.resolve({ x: 2, y: 1.5, z: 2 }, { x: 6, y: 1.5, z: 2 }, 4);
    const rClosed = closedHandle.resolve({ x: 2, y: 1.5, z: 2 }, { x: 6, y: 1.5, z: 2 }, 4);
    const rWall = wallHandle.resolve({ x: 2, y: 1.5, z: 2 }, { x: 6, y: 1.5, z: 2 }, 4);
    assert.ok(rOpen.success && rClosed.success && rWall.success);
    assert.ok(rOpen.value.transmissionBands && rClosed.value.transmissionBands && rWall.value.transmissionBands);
    // High-frequency (4 kHz) transmission strictly decreases: open door > closed door > solid wall!
    const hiOpen = rOpen.value.transmissionBands[2]!.gain;
    const hiClosed = rClosed.value.transmissionBands[2]!.gain;
    const hiWall = rWall.value.transmissionBands[2]!.gain;
    assert.ok(hiOpen > hiClosed && hiClosed > hiWall, `${hiOpen} > ${hiClosed} > ${hiWall}`);

    // End-to-end mixProductionSound consumer: cue with region source resolves spatial placement from plan.rooms.
    const cueAudio = Float32Array.from({ length: 2400 }, (_, i) => 0.3 * Math.sin((2 * Math.PI * 440 * i) / 48000));
    const plan: IAutoMovieProductionSoundPlan = {
      version: 1,
      inputFingerprint: "sha256:" + "0".repeat(64),
      fps: 24,
      frameRate: { numerator: 24, denominator: 1 },
      sampleRate: 48000,
      totalFrames: 24,
      channels: 2,
      rooms: [
        {
          id: "east-room",
          size: { volumeCubicMeters: 48, surfaceSquareMeters: 80 },
          reverberationTimeSeconds: 0.4,
          faces: boxFaces(4, 8).map((f) => ({ id: f.id, outline: f.outline, absorption: { bands: [{ hz: 1000, absorption: 0.2 }] } })),
        },
      ],
      events: [],
      cues: [
        {
          id: "c1",
          asset: "tone.wav",
          startFrame: 0,
          durationFrames: 1,
          sourceOffsetFrame: 0,
          sourceDurationFrames: 1,
          gain: 1,
          fadeInFrames: 0,
          fadeOutFrames: 0,
          bus: "effects",
          source: { type: "region", path: ["east-room"], spreadMeters: 1 },
          seed: 1,
        },
      ],
      dialogue: [],
    };
    const mixed = mixProductionSound({
      plan,
      assets: new Map([["tone.wav", cueAudio]]),
    });
    assert.ok(mixed.success);
    // East room (+X = +6 m relative to listener at origin) pans energy to the right channel!
    let leftEnergy: number = 0;
    let rightEnergy: number = 0;
    for (let i: number = 0; i < mixed.value.pcm.length; i += 2) {
      leftEnergy += mixed.value.pcm[i]! * mixed.value.pcm[i]!;
      rightEnergy += mixed.value.pcm[i + 1]! * mixed.value.pcm[i + 1]!;
    }
    assert.ok(rightEnergy > leftEnergy, `right=${rightEnergy} should exceed left=${leftEnergy}`);
  });

  test("mixFilm binds real staged bodies, camera cuts, multi-actor sets, explicit overrides and roomTone beds without sound events (#8847)", (): void => {
    let cameraReads: number = 0;
    let stagedReads: number = 0;
    const production = {
      type: "production",
      sequenceId: "seq-8847",
      rate: { numerator: 24, denominator: 1 },
      duration: 1,
      layout: {
        id: "seq-8847",
        rate: { numerator: 24, denominator: 1 },
        duration: 1,
        entries: [
          { entryId: "shot-a", type: "play", activeStart: 0, activeEnd: 0.5 },
          { entryId: "shot-b", type: "play", activeStart: 0.5, activeEnd: 1.0 },
        ],
      },
      layerCamera(entryId: string) {
        ++cameraReads;
        return {
          success: true,
          value: {
            camera:
              entryId === "shot-a"
                ? { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } }
                : { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 1, z: 0, w: 0 } },
            projection: { fovDegrees: 45, near: 0.1, far: 100, aspect: 16 / 9, focalLengthMillimeters: 50 },
          },
        };
      },
      layerStaged() {
        ++stagedReads;
        return {
          success: true,
          value: {
            motion: {
              bodies: [{ id: "cart" }, { id: "singer-a" }, { id: "singer-b" }],
            },
            sample: {
              second: 0,
              side: "right",
              bodies: [
                { type: "present", frames: Float64Array.of(4, 0, -2, 0, 0, 0, 1), values: Float64Array.of(), loose: [] },
                { type: "present", frames: Float64Array.of(-3, 0, -2, 0, 0, 0, 1), values: Float64Array.of(), loose: [] },
                { type: "present", frames: Float64Array.of(3, 0, -2, 0, 0, 0, 1), values: Float64Array.of(), loose: [] },
              ],
            },
          },
        };
      },
      layer() {
        return { success: true, value: { type: "play", entryId: "shot-a", view: { draws: [] } } };
      },
    } as unknown as IAutoMovieProductionReader;

    const tone = Float32Array.from({ length: 48_000 }, (_, i) =>
      0.25 * Math.sin((2 * Math.PI * 500 * i) / 48_000),
    );

    // 1) Zero sound events: prepareProductionSoundSampler + mixProductionSound resolve staged body "cart" across the camera cut, multi-actor choir ambiguity, and spatialized roomTone bed.
    const rooms = [
      {
        id: "east-hall",
        size: { volumeCubicMeters: 64, surfaceSquareMeters: 96 },
        reverberationTimeSeconds: 0.5,
        faces: [
          {
            id: "f0",
            outline: [
              { x: 5, y: 0, z: -2 },
              { x: 9, y: 0, z: -2 },
              { x: 9, y: 4, z: -2 },
              { x: 5, y: 4, z: -2 },
            ],
            absorption: { bands: [{ hz: 1000, absorption: 0.2 }] },
          },
        ],
      },
    ];
    const sampler = prepareProductionSoundSampler({
      production,
      frameRate: { numerator: 24, denominator: 1 },
      speakers: [
        { speaker: "choir", actor: "singer-a" },
        { speaker: "choir", actor: "singer-b" },
      ],
      rooms,
    });
    const cutMix = mixProductionSound(
      {
        plan: {
          version: 1,
          inputFingerprint: "sha256:" + "1".repeat(64),
          fps: 24,
          frameRate: { numerator: 24, denominator: 1 },
          sampleRate: 48_000,
          totalFrames: 24,
          channels: 2,
          rooms,
          events: [],
          cues: [
            {
              id: "cart-cue",
              asset: "cart.wav",
              startFrame: 0,
              durationFrames: 24,
              sourceOffsetFrame: 0,
              sourceDurationFrames: 24,
              gain: 1,
              fadeInFrames: 0,
              fadeOutFrames: 0,
              bus: "effects",
              source: { type: "body", path: ["cart"] },
              seed: 1,
            },
            {
              id: "choir-ambiguous",
              asset: "cart.wav",
              startFrame: 0,
              durationFrames: 4,
              sourceOffsetFrame: 0,
              sourceDurationFrames: 24,
              gain: 0.2,
              fadeInFrames: 0,
              fadeOutFrames: 0,
              bus: "effects",
              source: { type: "body", path: ["choir"] },
              seed: 2,
            },
          ],
          dialogue: [],
          roomTone: [
            {
              id: "hall-bed",
              startFrame: 0,
              endFrame: 24,
              levelDbfs: -24,
              tiltDbPerOctave: 0,
              seed: 42,
              source: { type: "region", path: ["east-hall"], spreadMeters: 2 },
            },
          ],
        },
        assets: new Map([["cart.wav", tone]]),
      },
      undefined,
      sampler,
    );
    assert.equal(cutMix.success, true);
    assert.ok(cameraReads > 0 && stagedReads > 0);
    assert.ok(
      (cutMix.warnings ?? []).some((w) =>
        w.reason.includes("matches 2 actors without an actor selector"),
      ),
      "expected multi-actor ambiguity warning",
    );
    let preL = 0;
    let preR = 0;
    let postL = 0;
    let postR = 0;
    for (let f = 4_000; f < 16_000; ++f) {
      const l = cutMix.value.pcm[f * 2]!;
      const r = cutMix.value.pcm[f * 2 + 1]!;
      preL += l * l;
      preR += r * r;
    }
    for (let f = 32_000; f < 44_000; ++f) {
      const l = cutMix.value.pcm[f * 2]!;
      const r = cutMix.value.pcm[f * 2 + 1]!;
      postL += l * l;
      postR += r * r;
    }
    assert.ok(preR > preL, `pre-cut right=${preR} should exceed left=${preL}`);
    assert.ok(postL > postR, `post-cut left=${postL} should exceed right=${postR}`);

    // 2) Real mixFilm consumer wires production sampler to roomTone beds cleanly.
    const bedMix = mixFilm({
      production,
      frameRate: { numerator: 24, denominator: 1 },
      totalFrames: 12,
      sound: {
        lines: [],
        speakers: [],
        cues: [],
        rooms,
        roomTone: [
          {
            id: "hall-bed",
            startFrame: 0,
            endFrame: 12,
            levelDbfs: -20,
            tiltDbPerOctave: 0,
            seed: 42,
            source: { type: "region", path: ["east-hall"], spreadMeters: 2 },
          },
        ],
      },
      recordings: { lines: new Map(), assets: new Map() },
    });
    assert.ok(bedMix.success);
    let bedL = 0;
    let bedR = 0;
    for (let f = 2_000; f < 16_000; ++f) {
      const l = bedMix.value.pcm[f * 2]!;
      const r = bedMix.value.pcm[f * 2 + 1]!;
      bedL += l * l;
      bedR += r * r;
    }
    assert.ok(bedR > bedL, `spatialized east-hall roomTone bed right=${bedR} should exceed left=${bedL}`);

    // 3) Explicit `place` override on a cue skips production sampling completely.
    const beforeCam = cameraReads;
    const beforeStaged = stagedReads;
    const overrideMix = mixProductionSound(
      {
        plan: {
          version: 1,
          inputFingerprint: "sha256:" + "2".repeat(64),
          fps: 24,
          frameRate: { numerator: 24, denominator: 1 },
          sampleRate: 48_000,
          totalFrames: 12,
          channels: 2,
          events: [],
          cues: [
            {
              id: "explicit-cue",
              asset: "cart.wav",
              startFrame: 0,
              durationFrames: 6,
              sourceOffsetFrame: 0,
              sourceDurationFrames: 24,
              gain: 1,
              fadeInFrames: 0,
              fadeOutFrames: 0,
              bus: "effects",
              place: { keys: [{ frame: 0, position: { x: -2, y: 0, z: -1 } }] },
              source: { type: "body", path: ["cart"] },
              seed: 3,
            },
          ],
          dialogue: [],
        },
        assets: new Map([["cart.wav", tone]]),
      },
      undefined,
      sampler,
    );
    assert.ok(overrideMix.success);
    assert.equal(cameraReads, beforeCam);
    assert.equal(stagedReads, beforeStaged);

    // 4) Riding site source reads already-posed `environment.placements` ONCE without double-applying `ridingPlacementDeltas`.
    const ridingProduction = {
      ...production,
      layer() {
        return {
          success: true,
          value: {
            type: "play",
            entryId: "shot-a",
            view: {
              environment: {
                id: "env",
                key: "k-env",
                placements: [
                  {
                    id: "cabin/speaker",
                    entryId: "cabin",
                    path: ["cabin", "speaker"],
                    iterations: [],
                    // Already posed at +6 X (rest +2 X + delta +4 X) by `prepareShot`.
                    frame: {
                      position: { x: 6, y: 0, z: -2 },
                      rotation: { x: 0, y: 0, z: 0, w: 1 },
                    },
                    model: null,
                    bounds: null,
                    anchored: false,
                    anchoredParts: [],
                  },
                ],
                spaces: [],
              },
              ridingPlacementDeltas: {
                "cabin/speaker": {
                  position: { x: 4, y: 0, z: 0 },
                  rotation: { x: 0, y: 0, z: 0, w: 1 },
                },
              },
              draws: [],
            },
          },
        };
      },
    } as unknown as IAutoMovieProductionReader;
    const ridingSampler = prepareProductionSoundSampler({
      production: ridingProduction,
      frameRate: { numerator: 24, denominator: 1 },
    });
    const siteSample = ridingSampler.siteAt(["cabin", "speaker"], 0);
    assert.ok(siteSample !== null);
    assert.deepEqual(siteSample.position, { x: 6, y: 0, z: -2 });
  });
});
