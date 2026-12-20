import type {
  IAutoMovieMotionMovementClothFollow,
  IAutoMovieMotionOccurrence,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { preparePerformanceReader } from "../performance/preparePerformanceReader";
import { prepareFollowedCloth } from "./prepareFollowedCloth";

test("the displayed wearer drives each boundary once, including entry, before out-of-order playback", () => {
  const occurrence: IAutoMovieMotionOccurrence = { root: "costume", path: ["follow"], iterations: [] };
  const zero = { x: 0, y: 0, z: 0 };
  const rotation = { ...zero, w: 1 };
  const reads: number[] = [];
  const performance = preparePerformanceReader({
    actions: [], cues: [], events: [], custody: [], contacts: [], interactions: [], simulations: [],
  }, { start: 0, end: 0.5 }, ({ filmSecond }) => {
    reads.push(filmSecond);
    return { success: true, value: {
      filmSecond, shapes: [], effects: [], groupContacts: [], inHand: [], flights: [],
      performers: [{ id: "wearer", root: { position: { ...zero, x: -filmSecond }, rotation }, bones: null,
        placement: null, frames: [], polygon: null, motion: null, clinical: null, velocity: null,
        angularVelocity: null, surfaces: [], bindings: [], travel: [], limbs: [], layers: [], coverage: null }],
    } };
  });
  const movement: IAutoMovieMotionMovementClothFollow = {
    type: "clothFollow", wearer: "wearer", cloth: {
      type: "indexed-cloth", version: 1, units: "meter", id: "panel",
      rest: [0, 1, 0, 1, 1, 0, 0, 0, 0], indices: [0, 1, 2], mass: [1, 1, 1],
      solver: { fixedStepDuration: 0.25, gravity: zero, drag: 0, iterations: 4,
        referenceSpeed: 1, maxSteps: 2, stretchCompliance: 0.001 },
      anchors: [{ id: "corner", particle: 0, position: null,
        binding: { kind: "node", node: "wearer", offset: { ...zero, y: 1 } } }],
      states: [], colliders: [], wind: null, selfCollision: false,
    },
  };
  const model = { product(): never { assert.fail("Indexed particles already supply their rest geometry."); } };
  const result = prepareFollowedCloth(model, occurrence, movement, performance);
  if (!result.success) assert.fail(JSON.stringify(result.errors));
  const sample = result.value.cloth!;
  assert.equal(sample(1).positions[0], -0.5);
  assert.equal(sample(0.125).step, 0);
  assert.equal(sample(0.25).positions[0], -0.25);
  assert.deepEqual(reads, [0, 0.25, 0.5]);
  assert.ok(!prepareFollowedCloth(model, occurrence, { ...movement, wearer: "missing" }, performance).success);
});
