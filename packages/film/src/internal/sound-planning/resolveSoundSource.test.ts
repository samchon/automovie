import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type {
  IAutoMovieEnvironmentRoomFace,
  IAutoMovieProductionReader,
  IAutoMovieProductionSoundPlan,
} from "@automovie/interface";

import { mixFilm } from "../film-sound/mixFilm";
import { productionSound } from "../reader/productionSound";
import type { ProductionReader } from "../reader/ProductionReader";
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

    // 2. Moving linear body source checks endpoints + interior midpoint and simplifies to exact 2 keys.
    const moving = resolveSoundSource({
      path: "$input.plan.dialogue[1]",
      startFrame: 0,
      endFrame: 10,
      source: { type: "body", path: ["hero"], referenceMeters: 1.5 },
      sampler,
    });
    assert.equal(bodyCalls, 3);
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

  test("preserves exact site/region path identity, refuses missing affordances, preserves spread width, reversing motion, hard cuts, selected-actor rooms and room transitions (#8847)", (): void => {
    // 1. Exact path identity: two linked kiosks sharing leaf `speaker` (+1 m site on +6 m carrier = +7 m once),
    //    literal `/` and `%` segments distinguished, missing named affordance returns null (not placement center),
    //    and two carried shores with duplicated leaf resolve active stage spaces with zero `plan.rooms`.
    const identityProduction = {
      type: "production",
      sequenceId: "seq-id",
      rate: { numerator: 24, denominator: 1 },
      duration: 2,
      layout: {
        id: "seq-id",
        rate: { numerator: 24, denominator: 1 },
        duration: 2,
        entries: [{ entryId: "s0", type: "play", activeStart: 0, activeEnd: 2 }],
      },
      layerCamera() {
        return {
          success: true,
          value: {
            camera: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
            projection: { fovDegrees: 45, near: 0.1, far: 100, aspect: 16 / 9, focalLengthMillimeters: 50 },
          },
        };
      },
      layerStaged() {
        return { success: true, value: null };
      },
      layer(_entryId: string, second: number) {
        return {
          success: true,
          value: {
            type: "play",
            entryId: "s0",
            view: {
              environment: {
                id: "env-id",
                key: "k-id",
                placements: [
                  {
                    id: "kiosk-a",
                    entryId: "kiosk-a",
                    path: ["kiosk-a"],
                    iterations: [],
                    frame: { position: { x: 6, y: 0, z: -2 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
                    model: null,
                    bounds: null,
                    anchored: false,
                    anchoredParts: [],
                  },
                  {
                    id: "kiosk-b",
                    entryId: "kiosk-b",
                    path: ["kiosk-b"],
                    iterations: [],
                    frame: { position: { x: -6, y: 0, z: -2 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
                    model: null,
                    bounds: null,
                    anchored: false,
                    anchoredParts: [],
                  },
                  {
                    id: "literal-slash",
                    entryId: "literal-slash",
                    path: ["a/b", "c%20d"],
                    iterations: [],
                    frame: { position: { x: 11, y: 0, z: -2 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
                    model: null,
                    bounds: null,
                    anchored: true,
                    anchoredParts: [],
                  },
                  {
                    id: "split-slash",
                    entryId: "split-slash",
                    path: ["a", "b", "c%20d"],
                    iterations: [],
                    frame: { position: { x: -11, y: 0, z: -2 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
                    model: null,
                    bounds: null,
                    anchored: true,
                    anchoredParts: [],
                  },
                ],
                spaces: [
                  {
                    id: "north-shore",
                    path: ["north", "shore"],
                    surfaces: [],
                    frame: { position: { x: 8 + second, y: 0, z: -3 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
                  },
                  {
                    id: "south-shore",
                    path: ["south", "shore"],
                    surfaces: [],
                    frame: { position: { x: -8, y: 0, z: -3 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
                  },
                ],
              },
              draws: [
                {
                  placement: "kiosk-a",
                  model: {
                    affordances: [
                      {
                        id: "speaker",
                        kind: "site",
                        frame: { translation: { x: 1, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
                      },
                    ],
                  },
                },
                {
                  placement: "kiosk-b",
                  model: {
                    affordances: [
                      {
                        id: "speaker",
                        kind: "site",
                        frame: { translation: { x: -1, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
                      },
                    ],
                  },
                },
              ],
            },
          },
        };
      },
    } as unknown as IAutoMovieProductionReader;

    const idSampler = prepareProductionSoundSampler({
      production: identityProduction,
      frameRate: { numerator: 24, denominator: 1 },
    });
    assert.deepEqual(idSampler.siteAt(["kiosk-a", "speaker"], 0)?.position, { x: 7, y: 0, z: -2 });
    assert.deepEqual(idSampler.siteAt(["kiosk-b", "speaker"], 0)?.position, { x: -7, y: 0, z: -2 });
    assert.deepEqual(idSampler.siteAt(["a/b", "c%20d"], 0)?.position, { x: 11, y: 0, z: -2 });
    assert.deepEqual(idSampler.siteAt(["a", "b", "c%20d"], 0)?.position, { x: -11, y: 0, z: -2 });
    // Removed/missing named affordance MUST return null (never silently fall back to placement center!).
    assert.equal(idSampler.siteAt(["kiosk-a", "removed-speaker"], 0), null);
    // Carried active stage regions resolve by exact path tuple even with zero `plan.rooms`.
    assert.deepEqual(idSampler.regionAt(["north", "shore"], 0)?.center, { x: 8, y: 0, z: -3 });
    assert.deepEqual(idSampler.regionAt(["north", "shore"], 24)?.center, { x: 9, y: 0, z: -3 });
    assert.deepEqual(idSampler.regionAt(["south", "shore"], 0)?.center, { x: -8, y: 0, z: -3 });
    assert.equal(idSampler.regionAt(["shore"], 0), null);

    // 2. Extended region spreadMeters (0 vs 4 m at 10 m right): wider stereo diffuse fill while preserving power!
    const tone48k = Float32Array.from({ length: 48_000 }, (_, i) =>
      0.2 * Math.sin((2 * Math.PI * 440 * i) / 48_000),
    );
    const makeSpreadMix = (spreadMeters: number) =>
      mixProductionSound(
        {
          plan: {
            version: 1,
            inputFingerprint: "sha256:" + "3".repeat(64),
            fps: 24,
            frameRate: { numerator: 24, denominator: 1 },
            sampleRate: 48_000,
            totalFrames: 12,
            channels: 2,
            events: [],
            cues: [
              {
                id: "wide-region",
                asset: "t.wav",
                startFrame: 0,
                durationFrames: 12,
                sourceOffsetFrame: 0,
                sourceDurationFrames: 12,
                gain: 1,
                fadeInFrames: 0,
                fadeOutFrames: 0,
                bus: "effects",
                source: { type: "region", path: ["surf"], spreadMeters },
                seed: 1,
              },
            ],
            dialogue: [],
          },
          assets: new Map([["t.wav", tone48k]]),
        },
        undefined,
        {
          listenerAt: () => ({ position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } }),
          bodyAt: () => null,
          siteAt: () => null,
          regionAt: () => ({ center: { x: 10, y: 0, z: 0 } }),
        },
      );
    const narrow = makeSpreadMix(0);
    const wide = makeSpreadMix(4);
    assert.ok(narrow.success && wide.success);
    let narrowL = 0;
    let narrowR = 0;
    let wideL = 0;
    let wideR = 0;
    for (let i = 0; i < narrow.value.pcm.length; i += 2) {
      narrowL += narrow.value.pcm[i]! * narrow.value.pcm[i]!;
      narrowR += narrow.value.pcm[i + 1]! * narrow.value.pcm[i + 1]!;
      wideL += wide.value.pcm[i]! * wide.value.pcm[i]!;
      wideR += wide.value.pcm[i + 1]! * wide.value.pcm[i + 1]!;
    }
    assert.ok(wideL > narrowL + 1e-3, `wide left=${wideL} should exceed narrow left=${narrowL}`);
    assert.ok(Math.abs((wideL + wideR) - (narrowL + narrowR)) / (narrowL + narrowR) < 0.02);

    // 3. Reversing mid-shot motion (x = -2 at 0, +2 at 12, -2 at 24), hard cut at frame 24 (key.cut === true),
    //    multi-actor selected room (`actor: "B"` -> room-2), and mid-cue room transition A -> B!
    const reversing = resolveSoundSource({
      path: "$input.plan.cues[0]",
      startFrame: 0,
      endFrame: 25,
      source: { type: "body", path: ["runner"] },
      sampler: {
        listenerAt: () => ({ position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } }),
        bodyAt: (_p, frame) => {
          const x = frame <= 12 ? -2 + (4 * frame) / 12 : 2 - (4 * (frame - 12)) / 12;
          return { candidates: [{ id: "runner", position: { x, y: 0, z: -2 } }] };
        },
        siteAt: () => null,
        regionAt: () => null,
      },
    });
    assert.ok(reversing.place !== undefined && reversing.place.keys.length >= 3);
    assert.ok(
      reversing.place.keys.some((k) => k.frame === 12 && Math.abs(k.position.x - 2) < 1e-6),
      "expected interior key capturing x=+2 reversal at frame 12",
    );

    // Hard cut at frame 24: source left (-3) on frames 0..23, right (+3) on frames 24..47 -> cut key at 24 holds cleanly!
    const hardCut = resolveSoundSource({
      path: "$input.plan.cues[0]",
      startFrame: 0,
      endFrame: 48,
      source: { type: "body", path: ["cut-actor"] },
      sampler: {
        cutFrames: () => [24],
        listenerAt: () => ({ position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } }),
        bodyAt: (_p, frame) => ({
          candidates: [
            { id: "cut-actor", position: { x: frame < 24 ? -3 : 3, y: 0, z: -1 } },
          ],
        }),
        siteAt: () => null,
        regionAt: () => null,
      },
    });
    assert.ok(hardCut.place !== undefined);
    const cutKey = hardCut.place.keys.find((k) => k.frame === 24);
    assert.equal(cutKey?.cut, true);
    const cutAudio96k = Float32Array.from({ length: 96_000 }, (_, i) =>
      0.2 * Math.sin((2 * Math.PI * 500 * i) / 48_000),
    );
    const cutRendered = mixProductionSound({
      plan: {
        version: 1,
        inputFingerprint: "sha256:" + "4".repeat(64),
        fps: 24,
        frameRate: { numerator: 24, denominator: 1 },
        sampleRate: 48_000,
        totalFrames: 48,
        channels: 2,
        events: [],
        cues: [
          {
            id: "hard-cut",
            asset: "cut.wav",
            startFrame: 0,
            durationFrames: 48,
            sourceOffsetFrame: 0,
            sourceDurationFrames: 48,
            gain: 1,
            fadeInFrames: 0,
            fadeOutFrames: 0,
            bus: "effects",
            place: hardCut.place,
            seed: 1,
          },
        ],
        dialogue: [],
      },
      assets: new Map([["cut.wav", cutAudio96k]]),
    });
    assert.ok(cutRendered.success);
    // Sample 47,000 is inside frame 23 (pre-cut: must stay strictly left, no pre-cut drift to right!).
    // Sample 48,500 is inside frame 24 (post-cut: must be strictly right!).
    const preCutL = Math.abs(cutRendered.value.pcm[47_000 * 2]!);
    const preCutR = Math.abs(cutRendered.value.pcm[47_000 * 2 + 1]!);
    const postCutL = Math.abs(cutRendered.value.pcm[48_500 * 2]!);
    const postCutR = Math.abs(cutRendered.value.pcm[48_500 * 2 + 1]!);
    assert.ok(preCutL > preCutR * 2, `sample 47000 must stay left: L=${preCutL}, R=${preCutR}`);
    assert.ok(postCutR > postCutL * 2, `sample 48500 must jump right: L=${postCutL}, R=${postCutR}`);

    // Multi-actor room selection: actor A in room-1, actor B in room-2; choosing actor: "B" gets room-2!
    const chosenB = resolveSoundSource({
      path: "$input.plan.dialogue[0]",
      startFrame: 0,
      endFrame: 2,
      source: { type: "body", path: ["duo"], actor: "B" },
      sampler: {
        listenerAt: () => ({ position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } }),
        bodyAt: () => ({
          candidates: [
            { id: "A", position: { x: -2, y: 0, z: -2 }, room: "room-1" },
            { id: "B", position: { x: 2, y: 0, z: -2 }, room: "room-2" },
          ],
        }),
        siteAt: () => null,
        regionAt: () => null,
      },
    });
    assert.equal(chosenB.room, "room-2");
    assert.deepEqual(chosenB.place?.keys[0]?.position, { x: 2, y: 0, z: -2 });

    // Room transition A -> B mid-cue produces 2 contiguous roomSpans and sends each half to its own room!
    const roomTransition = resolveSoundSource({
      path: "$input.plan.cues[0]",
      startFrame: 0,
      endFrame: 24,
      source: { type: "body", path: ["walker"] },
      sampler: {
        listenerAt: () => ({ position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } }),
        bodyAt: (_p, frame) => ({
          candidates: [
            {
              id: "walker",
              position: { x: 0, y: 0, z: -2 },
              room: frame < 12 ? "room-a" : "room-b",
            },
          ],
        }),
        siteAt: () => null,
        regionAt: () => null,
      },
    });
    assert.equal(roomTransition.roomSpans.length, 2);
    assert.equal(roomTransition.roomSpans[0]!.room, "room-a");
    assert.equal(roomTransition.roomSpans[1]!.room, "room-b");
  });

  test("computes exact #8846 energy-weighted door transmission, multi-room strongest-path-per-band winners, inputRevision provenance, lazy O(1) loading, dynamic staged aperture and face error forwarding", (): void => {
    const pt = (x: number, y: number, z: number) => ({ x, y, z });
    const makeRoomBox = (
      id: string,
      x0: number,
      x1: number,
      openings: IAutoMovieEnvironmentRoomFace["openings"] = [],
      behindEast: string | null = null,
    ): IAutoMovieEnvironmentRoomFace[] => [
      { id: `${id}-floor`, kind: "floor", outline: [pt(x0, 0, 0), pt(x0, 0, 4), pt(x1, 0, 4), pt(x1, 0, 0)], holes: [], openings: [], normal: pt(0, 1, 0), material: null, behind: null },
      { id: `${id}-ceil`, kind: "ceiling", outline: [pt(x0, 3, 0), pt(x1, 3, 0), pt(x1, 3, 4), pt(x0, 3, 4)], holes: [], openings: [], normal: pt(0, -1, 0), material: null, behind: null },
      { id: `${id}-west`, kind: "wall", outline: [pt(x0, 0, 0), pt(x0, 3, 0), pt(x0, 3, 4), pt(x0, 0, 4)], holes: [], openings: [], normal: pt(1, 0, 0), material: null, behind: null },
      { id: `${id}-east`, kind: "wall", outline: [pt(x1, 0, 4), pt(x1, 3, 4), pt(x1, 3, 0), pt(x1, 0, 0)], holes: [], openings, normal: pt(-1, 0, 0), material: null, behind: behindEast },
      { id: `${id}-north`, kind: "wall", outline: [pt(x1, 0, 0), pt(x1, 3, 0), pt(x0, 3, 0), pt(x0, 0, 0)], holes: [], openings: [], normal: pt(0, 0, 1), material: null, behind: null },
      { id: `${id}-south`, kind: "wall", outline: [pt(x0, 0, 4), pt(x0, 3, 4), pt(x1, 3, 4), pt(x1, 0, 4)], holes: [], openings: [], normal: pt(0, 0, -1), material: null, behind: null },
    ];

    // 1. Exact 30 dB 1 kHz opening formula: closed = sqrt(0.001) ≈ 0.03162, half-open = sqrt(0.5005) ≈ 0.70746, full-open = 1.0.
    const env2 = {
      id: "two-rooms",
      key: "k-two",
      placements: [],
      spaces: [
        { id: "A", path: ["A"] as readonly [string, ...string[]], surfaces: [] },
        { id: "B", path: ["B"] as readonly [string, ...string[]], surfaces: [] },
      ],
    };
    const door2m2 = [pt(4, 0, 1), pt(4, 2, 1), pt(4, 2, 2), pt(4, 0, 2)];
    const doorHandle = preparePlaceAcoustics(env2, (id) =>
      id === "A"
        ? makeRoomBox("A", 0, 4, [{ id: "door-ab", to: "B", placement: "leaf-ab", outline: door2m2, fill: [{ area: 2, material: null }] }], "B")
        : makeRoomBox("B", 4, 8),
    )!;
    const closed = doorHandle.resolve(pt(2, 1.5, 2), pt(6, 1.5, 2), 4, 1, () => 1);
    const halfOpen = doorHandle.resolve(pt(2, 1.5, 2), pt(6, 1.5, 2), 4, 1, () => 0.5);
    const fullOpen = doorHandle.resolve(pt(2, 1.5, 2), pt(6, 1.5, 2), 4, 1, () => 0);
    assert.ok(closed.success && halfOpen.success && fullOpen.success);
    assert.ok(Math.abs(closed.value.transmissionBands![1]!.gain - Math.sqrt(0.001)) < 1e-6);
    assert.ok(Math.abs(halfOpen.value.transmissionBands![1]!.gain - Math.sqrt(0.5005)) < 1e-6);
    assert.ok(Math.abs(fullOpen.value.transmissionBands![1]!.gain - 1.0) < 1e-6);
    assert.notEqual(closed.value.inputRevision, halfOpen.value.inputRevision);
    assert.notEqual(halfOpen.value.inputRevision, fullOpen.value.inputRevision);

    // 2. Same-room inputRevision changes when moving emitter 2 -> 4 m and restores identically.
    const sameNear = doorHandle.resolve(pt(1, 1.5, 2), pt(3, 1.5, 2), 2, 1);
    const sameFar = doorHandle.resolve(pt(0.5, 1.5, 2), pt(3.5, 1.5, 2), 4, 1);
    const sameRestored = doorHandle.resolve(pt(1, 1.5, 2), pt(3, 1.5, 2), 2, 1);
    assert.ok(sameNear.success && sameFar.success && sameRestored.success);
    assert.notEqual(sameNear.value.inputRevision, sameFar.value.inputRevision);
    assert.equal(sameNear.value.inputRevision, sameRestored.value.inputRevision);

    // 3. Multi-room A-B-C with two open doors yields unity (1.0) across all bands, and independent
    //    per-band winners choose direct (20/50 dB) at 250 Hz and corridor (30/30 dB) at 4000 Hz!
    const env3 = {
      id: "three-rooms",
      key: "k-three",
      placements: [],
      spaces: [
        { id: "A", path: ["A"] as readonly [string, ...string[]], surfaces: [] },
        { id: "B", path: ["B"] as readonly [string, ...string[]], surfaces: [] },
        { id: "C", path: ["C"] as readonly [string, ...string[]], surfaces: [] },
      ],
    };
    const openChain = preparePlaceAcoustics(env3, (id) => {
      if (id === "A") return makeRoomBox("A", 0, 4, [{ id: "ab", to: "B", placement: null, outline: door2m2, fill: [] }]);
      if (id === "B") return makeRoomBox("B", 4, 8, [{ id: "bc", to: "C", placement: null, outline: [pt(8, 0, 1), pt(8, 2, 1), pt(8, 2, 2), pt(8, 0, 2)], fill: [] }]);
      return makeRoomBox("C", 8, 12);
    })!;
    const acOpen = openChain.resolve(pt(2, 1.5, 2), pt(10, 1.5, 2), 8);
    assert.ok(acOpen.success);
    assert.deepEqual(
      acOpen.value.transmissionBands?.map((b) => Math.round(b.gain * 1e6) / 1e6),
      [1, 1, 1],
    );

    const bandSplit = preparePlaceAcoustics(
      env3,
      (id) => {
        if (id === "A") {
          return makeRoomBox(
            "A",
            0,
            4,
            [
              { id: "direct-ac", to: "C", placement: "p-direct", outline: door2m2, fill: [{ area: 2, material: null }] },
              { id: "corridor-ab", to: "B", placement: "p-ab", outline: door2m2, fill: [{ area: 2, material: null }] },
            ],
          );
        }
        if (id === "B") {
          return makeRoomBox("B", 4, 8, [{ id: "corridor-bc", to: "C", placement: null, outline: [pt(8, 0, 1), pt(8, 2, 1), pt(8, 2, 2), pt(8, 0, 2)], fill: [] }]);
        }
        return makeRoomBox("C", 8, 12);
      },
      undefined,
      {
        constructionLossDb: ({ opening }) => {
          if (opening?.id === "direct-ac") return [20, 40, 50];
          if (opening?.id === "corridor-ab") return [30, 30, 30];
          return undefined;
        },
      },
    )!;
    const splitRes = bandSplit.resolve(pt(2, 1.5, 2), pt(10, 1.5, 2), 8);
    assert.ok(splitRes.success && splitRes.value.transmissionBands !== undefined);
    // 250 Hz wins direct (20 dB -> 0.1), 1000 Hz & 4000 Hz win corridor (30 dB -> sqrt(0.001) ≈ 0.03162)!
    assert.ok(Math.abs(splitRes.value.transmissionBands[0]!.gain - 0.1) < 1e-6);
    assert.ok(Math.abs(splitRes.value.transmissionBands[1]!.gain - Math.sqrt(0.001)) < 1e-6);
    assert.ok(Math.abs(splitRes.value.transmissionBands[2]!.gain - Math.sqrt(0.001)) < 1e-6);

    // 4. Lazy O(1) loading across N = 8 and 2N = 16 bounded rooms: 0 reads unused, 1 read for 1 same-room query!
    for (const roomTotal of [8, 16]) {
      let reads: number = 0;
      const spaces = Array.from({ length: roomTotal }, (_, i) => ({
        id: `r-${i}`,
        path: [`r-${i}`] as readonly [string, ...string[]],
        surfaces: [] as readonly string[],
      }));
      const placements = Array.from({ length: roomTotal }, (_, i) => ({
        id: `box-${i}`,
        entryId: `box-${i}`,
        path: [`r-${i}`, `box-${i}`] as readonly [string, ...string[]],
        iterations: [],
        frame: { position: pt(i * 10, 0, 0), rotation: { x: 0, y: 0, z: 0, w: 1 } },
        model: null,
        bounds: { min: pt(i * 10, 0, 0), max: pt(i * 10 + 4, 3, 4) },
        anchored: true,
        anchoredParts: [],
      }));
      const lazyHandle = preparePlaceAcoustics(
        { id: `bldg-${roomTotal}`, key: `k-${roomTotal}`, spaces, placements },
        (id) => {
          ++reads;
          const idx = Number(id.slice(2));
          return makeRoomBox(id, idx * 10, idx * 10 + 4);
        },
      )!;
      assert.equal(reads, 0, "no sound demand must perform 0 roomFaces reads");
      const hit = lazyHandle.resolve(pt(1, 1.5, 2), pt(3, 1.5, 2), 2);
      assert.ok(hit.success && hit.value.path === "same-room");
      assert.equal(reads, 1, `N=${roomTotal}: single same-room event must read only 1 room`);
    }

    // 5. productionSound exercises live dynamic staged door aperture (shut -> open -> shut)
    //    AND forwards roomFaces query failures instead of swallowing them as null!
    const doorQuatAt = (second: number): readonly [number, number, number, number] =>
      Math.abs(second - 0.5) < 0.1
        ? [0, Math.SQRT1_2, 0, Math.SQRT1_2] // 90 deg open at t = 0.5 s
        : [0, 0, 0, 1]; // shut at t = 0.0 s and t = 1.0 s
    const doorPlacement = {
      id: "leaf-ab",
      entryId: "leaf-ab",
      path: ["leaf-ab"] as readonly [string, ...string[]],
      iterations: [],
      frame: { position: pt(4, 0, 1), rotation: { x: 0, y: 0, z: 0, w: 1 } },
      model: null,
      bounds: null,
      anchored: false,
      anchoredParts: [],
    };
    const siblingPlacement = {
      id: "leaf-sibling",
      entryId: "leaf-sibling",
      path: ["leaf-sibling"] as readonly [string, ...string[]],
      iterations: [],
      frame: { position: pt(4, 0, 3), rotation: { x: 0, y: 0, z: 0, w: 1 } },
      model: null,
      bounds: null,
      anchored: false,
      anchoredParts: [],
    };
    const stagedEnv2 = {
      id: "door-stage",
      key: "k-door-stage",
      placements: [doorPlacement, siblingPlacement],
      spaces: [
        { id: "A", path: ["A"] as readonly [string, ...string[]], surfaces: [] },
        { id: "B", path: ["B"] as readonly [string, ...string[]], surfaces: [] },
      ],
    };
    const sampleBodiesAt = (second: number) => {
      const [qx, qy, qz, qw] = doorQuatAt(second);
      return {
        second,
        side: "right" as const,
        bodies: [
          { type: "present" as const, frames: Float64Array.of(2, 1.5, 2, 0, 0, 0, 1), values: Float64Array.of(), loose: [] },
          { type: "present" as const, frames: Float64Array.of(4, 0, 1, qx, qy, qz, qw), values: Float64Array.of(), loose: [] },
          { type: "present" as const, frames: Float64Array.of(4, 0, 3, 0, 0, 0, 1), values: Float64Array.of(), loose: [] },
        ],
      };
    };
    const makeDoorProduction = (roomFacesFn: (stage: unknown, spaceId: string) => unknown) =>
      ({
        sequenceId: "seq-door",
        bound: {
          sequence: { id: "seq-door", name: "door", rate: { numerator: 24, denominator: 1 }, entries: [] },
          edit: {
            count: 30,
            display: { rate: { numerator: 24, denominator: 1 } },
            spans: [
              {
                index: 0,
                start: { n: 0n, d: 1n },
                end: { n: 30n, d: 24n },
                activeStart: { n: 0n, d: 1n },
                activeEnd: { n: 30n, d: 24n },
                offset: { n: 0n, d: 1n },
                origin: { n: 0n, d: 1n },
                speed: { n: 1n, d: 1n },
              },
            ],
            boundaries: new Map(),
          },
        },
        events: [
          { id: "chime", entryId: "e0", shotId: "sh0", frame: 0, filmSecond: 0, staged: null },
          { id: "chime", entryId: "e0", shotId: "sh0", frame: 12, filmSecond: 0.5, staged: null },
          { id: "chime", entryId: "e0", shotId: "sh0", frame: 24, filmSecond: 1.0, staged: null },
        ],
        plays: new Map([
          [
            "e0",
            {
              stage: stagedEnv2,
              binding: {
                range: { start: { n: 0n, d: 1n }, end: { n: 30n, d: 24n } },
                shot: {
                  id: "sh0",
                  events: [
                    {
                      id: "chime",
                      kind: "arrival",
                      subjects: ["bell"],
                      sound: { source: { type: "recording", asset: "bell.wav" } },
                    },
                  ],
                },
              },
              contacts: new Map(),
              camera: () => ({
                success: true,
                value: {
                  camera: { position: pt(6, 1.5, 2), rotation: { x: 0, y: 0, z: 0, w: 1 } },
                  projection: { left: -1, right: 1, bottom: -1, top: 1, near: 0.1, far: 100 },
                },
              }),
              staged: {
                motion: {
                  interval: { start: 0, end: 1.25 },
                  events: [],
                  bodies: [
                    { id: "bell", rig: { rig: { links: [{ id: "root", parent: null }], sites: [], solids: [], materials: [] } } },
                    { id: "door-body", rig: { rig: { links: [{ id: "root", parent: null }], sites: [], solids: [], materials: [] } } },
                    { id: "sibling-body", rig: { rig: { links: [{ id: "root", parent: null }], sites: [], solids: [], materials: [] } } },
                  ],
                  relations: [],
                },
                names: {
                  bodies: new Map([
                    ["bell", 0],
                    ["door-body", 1],
                    ["sibling-body", 2],
                  ]),
                  links: new Map(),
                  sites: new Map(),
                },
                placed: new Map([
                  ["door-body", doorPlacement],
                  ["sibling-body", siblingPlacement],
                ]),
                follow: (second: number) => ({ filmSecond: second, place: () => null }),
                playerFor: () => ({
                  read: ({ second }: { second: number }) => sampleBodiesAt(second),
                }),
                read: (second: number) => sampleBodiesAt(second),
              },
            },
          ],
        ]),
        stages: {
          roomFaces: roomFacesFn,
        },
        entryIndex: () => 0,
      }) as unknown as ProductionReader;

    const dynamicResult = productionSound(
      makeDoorProduction((_stage, spaceId) => ({
        success: true,
        value:
          spaceId === "A"
            ? makeRoomBox(
                "A",
                0,
                4,
                [
                  { id: "door-ab", to: "B", placement: "leaf-ab", outline: door2m2, fill: [{ area: 2, material: null }] },
                ],
                "B",
              )
            : makeRoomBox("B", 4, 8),
      })),
    );
    assert.equal(dynamicResult.success, true);
    assert.equal(dynamicResult.value?.events.length, 3);
    const [evShut0, evOpen1, evShut2] = dynamicResult.value!.events;
    assert.ok(evShut0!.acousticResponse?.success && evOpen1!.acousticResponse?.success && evShut2!.acousticResponse?.success);
    const g0 = evShut0!.acousticResponse.value.transmissionBands![1]!.gain;
    const g1 = evOpen1!.acousticResponse.value.transmissionBands![1]!.gain;
    const g2 = evShut2!.acousticResponse.value.transmissionBands![1]!.gain;
    assert.ok(Math.abs(g0 - Math.sqrt(0.001)) < 1e-5, `shut t=0 gain=${g0}`);
    assert.ok(Math.abs(g1 - 1.0) < 1e-5, `open t=0.5 gain=${g1}`);
    assert.ok(Math.abs(g2 - Math.sqrt(0.001)) < 1e-5, `shut t=1.0 gain=${g2}`);
    assert.notEqual(evShut0!.acousticResponse.value.inputRevision, evOpen1!.acousticResponse.value.inputRevision);
    assert.equal(evShut0!.acousticResponse.value.inputRevision, evShut2!.acousticResponse.value.inputRevision);

    // Sibling closed door control: if opening points to unmoved sibling placement, middle event stays shut!
    const siblingResult = productionSound(
      makeDoorProduction((_stage, spaceId) => ({
        success: true,
        value:
          spaceId === "A"
            ? makeRoomBox(
                "A",
                0,
                4,
                [
                  { id: "door-sib", to: "B", placement: "leaf-sibling", outline: door2m2, fill: [{ area: 2, material: null }] },
                ],
                "B",
              )
            : makeRoomBox("B", 4, 8),
      })),
    );
    assert.equal(siblingResult.success, true);
    const sibMid = siblingResult.value!.events[1]!.acousticResponse;
    assert.ok(sibMid?.success);
    assert.ok(Math.abs(sibMid.value.transmissionBands![1]!.gain - Math.sqrt(0.001)) < 1e-5);

    // Failing roomFaces query forwards error instead of silently returning null!
    const failedFacesResult = productionSound(
      makeDoorProduction(() => ({
        success: false,
        value: null,
        errors: [
          {
            domain: "compiler",
            kind: "stale",
            severity: "error",
            path: "$input.environment.spaces[0]",
            value: "A",
            expected: "Valid room faces",
            reason: "Room faces failed to compile",
            fix: "Fix room geometry",
          },
        ],
      })),
    );
    assert.equal(failedFacesResult.success, false);
    assert.ok(
      failedFacesResult.errors.some((e) => e.reason === "Room faces failed to compile"),
      "expected roomFaces compiler failure to be forwarded instead of discarded",
    );

    // 6. Measured physical construction transmission loss (#9007):
    //    - Real `productionSound` consumer uses actual wall/fill materials (`concrete` vs `wood` vs `fabric`,
    //      plus custom `IAutoMovieModelSubstance` mass-law density and composite multi-material `opening.fill`),
    //      changing both `transmissionBands` and `inputRevision`.
    //    - Declared physical materials emit ZERO missing-loss warnings; unmeasured `material: null` emits a typed warning!
    const fabricResult = productionSound(
      makeDoorProduction((_stage, spaceId) => ({
        success: true,
        value:
          spaceId === "A"
            ? makeRoomBox(
                "A",
                0,
                4,
                [{ id: "curtain", to: "B", placement: "leaf-sibling", outline: door2m2, fill: [{ area: 2, material: "fabric" }] }],
                "B",
              ).map((f) => ({ ...f, material: "concrete" as const }))
            : makeRoomBox("B", 4, 8).map((f) => ({ ...f, material: "concrete" as const })),
      })),
    );
    const concreteWallResult = productionSound(
      makeDoorProduction((_stage, spaceId) => ({
        success: true,
        value:
          spaceId === "A"
            ? makeRoomBox("A", 0, 4, [], "B").map((f) => ({ ...f, material: "concrete" as const }))
            : makeRoomBox("B", 4, 8).map((f) => ({ ...f, material: "concrete" as const })),
      })),
    );
    const customDensityResult = productionSound(
      makeDoorProduction((_stage, spaceId) => ({
        success: true,
        value:
          spaceId === "A"
            ? makeRoomBox(
                "A",
                0,
                4,
                [
                  {
                    id: "composite-door",
                    to: "B",
                    placement: "leaf-sibling",
                    outline: door2m2,
                    fill: [
                      {
                        area: 1,
                        material: {
                          id: "heavy-lead-core",
                          density: { value: 11340, source: "handbook" },
                        },
                      },
                      { area: 1, material: "glass" },
                    ],
                  },
                ],
                "B",
              ).map((f) => ({ ...f, material: "brick" as const }))
            : makeRoomBox("B", 4, 8).map((f) => ({ ...f, material: "brick" as const })),
      })),
    );
    assert.ok(fabricResult.success && concreteWallResult.success && customDensityResult.success);
    const fabResp = fabricResult.value!.events[0]!.acousticResponse;
    const concResp = concreteWallResult.value!.events[0]!.acousticResponse;
    const compResp = customDensityResult.value!.events[0]!.acousticResponse;
    assert.ok(fabResp?.success && concResp?.success && compResp?.success);
    // Declared physical materials produce ZERO missing-loss warnings!
    assert.equal(fabResp.warnings, undefined);
    assert.equal(concResp.warnings, undefined);
    assert.equal(compResp.warnings, undefined);
    // Unmeasured `material: null` fallback (from `siblingResult` above) emits a typed advisory warning!
    assert.ok(
      (sibMid.warnings ?? []).some((w) => w.kind === "coverage" && w.reason.includes("lacks a measured construction material")),
      "unmeasured material: null partition must emit typed advisory warning",
    );
    // Physical ordering: fabric curtain (10 dB @ 1 kHz -> ~0.316) >> composite lead+glass >> solid concrete wall (52 dB -> ~0.0025)!
    const fab1k = fabResp.value.transmissionBands![1]!.gain;
    const comp1k = compResp.value.transmissionBands![1]!.gain;
    const conc1k = concResp.value.transmissionBands![1]!.gain;
    assert.ok(fab1k > 0.25 && fab1k > comp1k && comp1k > conc1k && conc1k < 0.01, `fab=${fab1k} > comp=${comp1k} > conc=${conc1k}`);
    assert.notEqual(fabResp.value.inputRevision, concResp.value.inputRevision);
  });
});
