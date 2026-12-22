import type {
  AutoMovieHumanoidBone as Bone,
  IAutoMovieEnvironmentCollisionShape as Shape,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanAction } from "../human-action/IHumanAction";
import type { IPlacedTrack } from "../performance/IPlacedTrack";
import { MotionEnvelope } from "../performance/MotionEnvelope";
import { preparePerformanceReader } from "../performance/preparePerformanceReader";
import { prepareRootTracks } from "../performance/prepareRootTracks";
import { retainedMotion } from "../performance/retainedMotion";
import type { IRig } from "../performance/retainedRigs";
import { shapeId } from "../performance/shapeId";
import { prepareKeepClear } from "./prepareKeepClear";

type Passage = Extract<IHumanAction.Part, { type: "keepClear" }>["props"];
const passage: Passage = {
  obstacle: { type: "entity", entity: "loop" }, regions: ["soleLeft", "soleRight"],
  start: "takeoff1", end: "landed3",
};
const row: Reader.IAction = {
  action: "skip", performer: "a", program: "exercise", occurrence: { root: "skip", path: [], iterations: [] },
  role: null, overlay: null, entry: 0, interval: { start: 0, end: 7 }, entryBase: "standing", exitBase: "standing",
  defaults: [], variations: [], requested: undefined, events: [], decisive: null,
  instants: Object.entries({ takeoff1: 1, landed1: 2, takeoff2: 3, landed2: 4, takeoff3: 5, landed3: 6 })
    .map(([name, filmSecond]) => ({ name, filmSecond })),
};
const channel = { type: "position", entity: "loop", name: "root", frame: "world" } as const;
const radius: number = 0.125;
const bones: readonly Bone[] = ["leftFoot", "rightFoot", "leftToes", "rightToes", "leftHand"];

function frame(x: number, y: number): Frame {
  return { position: { x, y, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
}

function subject(id: string, root: Frame): Reader.ISubject {
  return { id, root, placement: null, frames: [], velocity: null, angularVelocity: null, clinical: null,
    polygon: null, bones: null, motion: null, layers: [], travel: [], limbs: [], bindings: [], surfaces: [], coverage: null };
}

function cell(id: string, part: string, at: Frame): Shape {
  const { x, y } = at.position;
  return { id: shapeId(id, part, "cell"), entryId: id, partId: part, frame: at, material: null,
    geometry: { kind: "sphere", radius }, anchored: false, bounds: {
      min: { x: x - radius, y: y - radius, z: -radius }, max: { x: x + radius, y: y + radius, z: radius },
    } };
}

function cross(y: number, start: number, end: number): IPlacedTrack {
  return {
    performer: "loop", action: "swing", start, end, stop: end,
    command: { type: "curve", start: "enter", end: "exit", shape: "linear",
      keys: { type: "position", channel, from: frame(-1, y).position, to: frame(1, y).position } },
  };
}

function jump(time: number, value: Vector): IPlacedTrack {
  return { performer: "loop", action: "jump", start: time, end: time, stop: time,
    command: { type: "hold", start: "at", end: "at", constant: { type: "position", channel, value } } };
}

function playback(
  obstacle: Frame,
  tracks: readonly IPlacedTrack[] = [],
  evidence: "complete" | "no-speed" | "missing-toes" | "resize" = "complete",
): Reader {
  const origin: Frame = frame(0, 0);
  const rig: IRig = {
    human: true, parents: new Map(bones.map((bone) => [bone, null])),
    sites: new Map(),
    geometry: { joints: [], segments: bones.map((bone) => ({
      bone, shapes: [{ id: "cell", kind: "sphere", radius, material: "skin", transform: origin }],
    })) },
  };
  const actor = prepareRootTracks(subject("a", origin), bones.map((bone, i) => cell("a", bone, frame(0, i))),
    [], row.interval);
  const loop = prepareRootTracks(subject("loop", obstacle), [cell("loop", "cord", obstacle)], tracks, row.interval);
  const reader: Reader = preparePerformanceReader({
    actions: [row], events: [], custody: [], cues: [], contacts: [], interactions: [], simulations: [],
  }, row.interval, (instant) => {
    const a = actor.sample(instant), b = loop.sample(instant);
    const shapes: Shape[] = a.shapes.filter((shape) => evidence !== "missing-toes" || shape.partId !== "rightToes");
    if (evidence === "resize" && instant.filmSecond === 3 && instant.side === "left")
      shapes[0] = { ...shapes[0]!, geometry: { kind: "sphere", radius: 1 } };
    return { success: true, value: { filmSecond: instant.filmSecond, performers: [a.subject, b.subject],
      shapes: [...shapes, ...b.shapes], effects: [], groupContacts: [], inHand: [], flights: [] } };
  }, undefined, undefined, undefined, new Map([["a", rig]]));
  if (evidence !== "no-speed")
    Object.defineProperty(reader, retainedMotion, { value: new MotionEnvelope([actor, loop]) });
  return reader;
}

function check(reader: Reader, props: Passage = passage): ReturnType<typeof prepareKeepClear> {
  return prepareKeepClear({ row, parts: [{ type: "keepClear", props }] }, reader);
}

test("both foot and toe solids are protected between beats, including the stance after a landing", () => {
  for (const [i, time] of [1.5, 2.5, 4.5, 5.5].entries()) {
    const result = check(playback(frame(-1, i), [cross(i, time - 0.25, time + 0.25)]));
    assert.ok(!result.success);
    const verdict = result.errors[0]!.verdict;
    assert.ok(verdict?.type === "violation");
    assert.equal(verdict.witness.filmTime, time);
  }
});

test("the grip may touch while the soles clear, but a body landing protects every carrier", () => {
  const reader: Reader = playback(frame(-1, 4), [cross(4, 3, 4)]);
  assert.ok(check(reader).success);
  const result = prepareKeepClear({ row, parts: [
    { type: "flight", props: { start: passage.start, end: passage.end, landing: "body" } },
    { type: "keepClear", props: passage },
  ] }, reader);
  assert.ok(!result.success && result.errors[0]!.verdict?.type === "violation");
});

test("the exact closing pose and the incoming limit are independently protected", () => {
  const clear: Frame = frame(1, 0);
  const blocked: Frame = frame(0, 0);
  for (const tracks of [
    [jump(6, blocked.position)],
    [cross(0, 5, 7), jump(6, clear.position)],
  ]) assert.ok(!check(playback(clear, tracks)).success);
  assert.ok(check(playback(clear, [jump(6.5, blocked.position)])).success);
  assert.ok(check(playback(blocked, [jump(1, clear.position)])).success);
});

test("unknown speeds, incomplete carriers and changing geometry cannot certify a passage", () => {
  for (const mode of ["no-speed", "missing-toes", "resize"] as const) {
    const result = check(playback(frame(2, 0), [], mode));
    assert.ok(!result.success && result.errors[0]!.verdict?.type === "undecided");
  }
});

test("zero margin forbids touching and a positive minimum accepts an exact stationary gap", () => {
  assert.ok(!check(playback(frame(0.25, 0))).success);
  const reader: Reader = playback(frame(0.5, 0));
  assert.ok(check(reader, { ...passage, gap: 0.25 }).success);
  assert.ok(!check(reader, { ...passage, gap: 0.375 }).success);
  const result = prepareKeepClear({ row: { ...row, defaults: [{
    key: "clearance.margin", value: 0.375, unit: "m", overridden: true,
    source: { type: "cited", citation: "Test assembly drawing, clearance dimension" },
  }] }, parts: [{ type: "keepClear", props: passage }] }, reader);
  assert.ok(!result.success && result.errors[0]!.verdict?.type === "violation");
});

test("reject invalid gaps, missing endpoints, clipped windows, absent sites and unsupported openings", () => {
  const reader: Reader = playback(frame(2, 0));
  for (const gap of [NaN, -1, Infinity]) assert.ok(!check(reader, { ...passage, gap }).success);
  assert.ok(!check(reader, { ...passage, end: "landed" }).success);
  assert.ok(!check(reader, { ...passage, start: "landed3", end: "takeoff1" }).success);
  assert.ok(!check(reader, { ...passage, regions: ["crown"] }).success);
  assert.ok(!check(reader, { ...passage, obstacle: { type: "aperture", entity: "loop" } }).success);
  assert.ok(!prepareKeepClear({ row: { ...row, interval: { start: 0, end: 5 } },
    parts: [{ type: "keepClear", props: passage }] }, reader).success);
});

test("surface obstacles certify strict half-space separation and reject penetration or insufficient gap", () => {
  const reader: Reader = playback(frame(2, 0));
  // Wall at z = 0.25 with +Y normal rotated onto -Z (facing the body at z = 0, sphere radius 0.125).
  const surface = (z: number): Passage["obstacle"] => ({
    type: "surface",
    frame: {
      type: "world",
      transform: {
        position: { x: 0, y: 0, z },
        rotation: { x: -Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 },
      },
    },
  });
  // Clearance from sphere (center z=0, radius 0.125) to z=0.25 is 0.125 m.
  assert.ok(check(reader, { ...passage, obstacle: surface(0.25), gap: 0.12 }).success);
  const close = check(reader, { ...passage, obstacle: surface(0.25), gap: 0.15 });
  assert.ok(!close.success && close.errors[0]!.verdict?.type === "violation");
  const penetrating = check(reader, { ...passage, obstacle: surface(0.05), gap: 0.02 });
  assert.ok(!penetrating.success && penetrating.errors[0]!.verdict?.type === "violation");
});

test("aperture obstacles certify passage through the opening and witness lintel or jamb violations", () => {
  const origin: Frame = frame(0, 0);
  const rig: IRig = {
    human: true, parents: new Map(bones.map((bone) => [bone, null])),
    sites: new Map(),
    geometry: { joints: [], segments: bones.map((bone) => ({
      bone, shapes: [{ id: "cell", kind: "sphere", radius, material: "skin", transform: origin }],
    })) },
  };
  const makeReader = (x: number, y: number): Reader => {
    const actor = prepareRootTracks(subject("a", frame(x, y)),
      bones.map((bone) => cell("a", bone, frame(x, y))), [], row.interval);
    const reader = preparePerformanceReader({
      actions: [row], events: [], custody: [], cues: [], contacts: [], interactions: [], simulations: [],
    }, row.interval, (instant) => {
      const a = actor.sample(instant);
      return { success: true, value: { filmSecond: instant.filmSecond, performers: [a.subject],
        shapes: a.shapes, effects: [], groupContacts: [], inHand: [], flights: [] } };
    }, undefined, undefined, undefined, new Map([["a", rig]]));
    Object.defineProperty(reader, retainedMotion, { value: new MotionEnvelope([actor]) });
    return reader;
  };
  const context = {
    snapshot: {
      selection: { target: "performance" as const, id: "doorway" },
      props: [{
        id: "frame",
        frame: origin,
        fixed: true,
        subject: { type: "reference" as const, target: "model" as const, id: "door" },
      }],
      timing: { humans: [] },
    },
    request: {
      model: {
        product: () => ({
          success: true as const,
          value: [{
            id: "opening",
            kind: "aperture" as const,
            width: 1.0,
            height: 2.0,
            extent: null,
            frame: { translation: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 } },
          }],
        }),
      },
    },
  } as unknown as Parameters<typeof prepareKeepClear>[2];
  const opening: Passage = { ...passage, obstacle: { type: "aperture", entity: "frame", id: "opening" }, gap: 0.05 };
  // Centered inside 1.0 x 2.0 opening at z = 0: nearest edge is 0.5 - 0.125 = 0.375 m > 0.05 m.
  assert.ok(prepareKeepClear({ row, parts: [{ type: "keepClear", props: opening }] }, makeReader(0, 1.0), context).success);
  // Touching lintel (y = 1.9, radius 0.125 -> top at 2.025 > 2.0).
  const lintel = prepareKeepClear({ row, parts: [{ type: "keepClear", props: opening }] }, makeReader(0, 1.9), context);
  assert.ok(!lintel.success && lintel.errors[0]!.verdict?.type === "violation");
  // Too close to right jamb (x = 0.35, radius 0.125 -> clearance 0.025 < 0.05).
  const jamb = prepareKeepClear({ row, parts: [{ type: "keepClear", props: opening }] }, makeReader(0.35, 1.0), context);
  assert.ok(!jamb.success && jamb.errors[0]!.verdict?.type === "violation");
  // Missing aperture id is refused cleanly.
  const missing = prepareKeepClear({ row, parts: [{ type: "keepClear", props: { ...opening, obstacle: { type: "aperture", entity: "frame", id: "other" } } }] }, makeReader(0, 1.0), context);
  assert.ok(!missing.success);
});
