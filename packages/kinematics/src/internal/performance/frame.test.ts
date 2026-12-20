import { AutoMovieGeometryTransform } from "@automovie/geometry";
import type { IAutoMovieMotionFrameTarget, IAutoMoviePerformanceReader as Reader } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { frame } from "./frame";
import { preparePerformanceReader } from "./preparePerformanceReader";

test("an extended reach intersects a forward ray on the retained moving arm", () => {
  const position = { x: 0, y: 0, z: 0 };
  const rotation = { ...position, w: 1 };
  const root = { position, rotation };
  const reader = preparePerformanceReader({
    actions: [], events: [], cues: [], custody: [], contacts: [], interactions: [], simulations: [],
  }, { start: 0, end: 1 }, ({ filmSecond }) => {
    const frames: Reader.IFrame[] = ["rightUpperArm", "rightLowerArm", "rightHand"].map((bone, i) => ({
      type: "joint", performer: "a", path: [bone],
      world: AutoMovieGeometryTransform.of({ x: filmSecond, y: 1 - i / 2, z: 0 }, rotation),
    }));
    const actor: Reader.ISubject = {
      id: "a", root, placement: null, frames, motion: null, clinical: null, polygon: null, bones: null,
      velocity: position, angularVelocity: position, surfaces: [], bindings: [], travel: [], limbs: [],
      layers: [], coverage: null,
    };
    return { success: true, value: {
      filmSecond, performers: [actor], shapes: [], flights: [], effects: [], groupContacts: [], inHand: [],
    } };
  });
  const target = {
    type: "offset", transform: { position: { ...position, z: 0.25 }, rotation },
    of: { type: "extended", limb: "arm", side: "right", share: 0.5, of: {
      type: "world", transform: { position: { x: 1, y: 0.7, z: 0 }, rotation },
    } },
  } satisfies IAutoMovieMotionFrameTarget;
  const hit = frame(reader, "a", target, { filmSecond: 1 });
  assert.ok(hit.success);
  assert.deepEqual(hit.value.rotation, rotation);
  assert.ok(Math.abs(hit.value.position.z - 0.65) <= Number.EPSILON);
  assert.equal(frame(reader, "a", target, { filmSecond: 0 }).success, false);
  assert.equal(frame(reader, "a", target, { filmSecond: 2 }).success, false);
  assert.equal(frame(reader, "a", { ...target.of, side: "left" }, { filmSecond: 1 }).success, false);
  assert.equal(frame(reader, "a", { ...target.of, share: 0 }, { filmSecond: 1 }).success, false);
});
