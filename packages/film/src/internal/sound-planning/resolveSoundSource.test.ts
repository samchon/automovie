import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type {
  IAutoMovieEnvironmentRoomFace,
  IAutoMovieProductionSoundPlan,
} from "@automovie/interface";

import { mixProductionSound } from "../sound-rendering/mixProductionSound";
import { preparePlaceAcoustics } from "../sound-rooms/preparePlaceAcoustics";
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
});
