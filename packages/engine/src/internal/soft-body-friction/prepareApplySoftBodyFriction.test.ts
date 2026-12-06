import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareApplySoftBodyFriction } from "./prepareApplySoftBodyFriction";

/**
 * Particle 1 travelled 0.3 m along x and 0.1 m down into a floor, which pushed
 * it 0.1 m back up.
 */
function moment(): {
  particle: number;
  position: Float64Array;
  predicted: Float64Array;
  before: readonly [number, number, number];
} {
  return {
    particle: 1,
    position: Float64Array.from([9, 9, 9, 0, 0, 0]),
    predicted: Float64Array.from([9, 9, 9, 0.3, 0, 0]),
    before: [0.3, -0.1, 0],
  };
}

test("sticks a particle whose slide is under mu times the push depth", () => {
  const sticking = moment();
  prepareApplySoftBodyFriction(5)(sticking);
  assert.deepEqual(Array.from(sticking.predicted), [9, 9, 9, 0, 0, 0]);
});

test("shortens a longer slide by mu times the push depth", () => {
  const sliding = moment();
  prepareApplySoftBodyFriction(0.5)(sliding);
  assert.ok(nclose(sliding.predicted[3]!, 0.25, 1e-15));
  assert.deepEqual(Array.from(sliding.predicted.subarray(4)), [0, 0]);
});

test("leaves a particle untouched without friction, push or slide", () => {
  const frictionless = moment();
  prepareApplySoftBodyFriction(0)(frictionless);
  assert.deepEqual(Array.from(frictionless.predicted), [9, 9, 9, 0.3, 0, 0]);

  const unpushed = { ...moment(), before: [0.3, 0, 0] as const };
  prepareApplySoftBodyFriction(1)(unpushed);
  assert.deepEqual(Array.from(unpushed.predicted), [9, 9, 9, 0.3, 0, 0]);

  const still = moment();
  still.position.set([0.3, -0.1, 0], 3);
  still.predicted.set([0.3, 0, 0], 3);
  prepareApplySoftBodyFriction(1)(still);
  assert.deepEqual(Array.from(still.predicted), [9, 9, 9, 0.3, 0, 0]);
});
