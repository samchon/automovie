import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { ISoftBodyEdge } from "../soft-body-lattice/ISoftBodyEdge";
import { prepareSoftBodyCompliantSweepSolve } from "./prepareSoftBodyCompliantSweepSolve";

/** One unit edge between particles 0 and 1, listed from both ends. */
const edges: ISoftBodyEdge[][] = [
  [{ at: 1, slot: 1, other: 1, rest: 1, family: 0 }],
  [{ at: 0, slot: 12, other: 0, rest: 1, family: 0 }],
];

function stretched(): {
  predicted: Float64Array;
  inverseMass: Float64Array;
  lambda: Float64Array;
} {
  return {
    predicted: Float64Array.from([0, 0, 0, 2, 0, 0]),
    inverseMass: Float64Array.from([1, 1]),
    lambda: new Float64Array(24),
  };
}

test("restores a stiff edge's rest length in one projection", () => {
  const moment = stretched();
  prepareSoftBodyCompliantSweepSolve(edges, [0, 0, 0], 0.1)(moment);
  assert.deepEqual(Array.from(moment.predicted), [0.5, 0, 0, 1.5, 0, 0]);
  assert.equal(moment.lambda[1], -0.5);
  assert.equal(moment.lambda[12], 0);
});

test("leaves a third of the stretch to a compliance of alpha = dt^2", () => {
  const moment = stretched();
  // alpha~ = 0.25 / 0.5^2 = 1, so delta = -1 / (1 + 1 + 1).
  prepareSoftBodyCompliantSweepSolve(edges, [0.25, 0, 0], 0.5)(moment);
  assert.equal(moment.lambda[1], -1 / 3);
  assert.equal(moment.predicted[0], 1 / 3);
  assert.equal(moment.predicted[3], 2 - 1 / 3);
});

test("skips an edge between two held particles", () => {
  const moment = stretched();
  moment.inverseMass.fill(0);
  prepareSoftBodyCompliantSweepSolve(edges, [0, 0, 0], 0.1)(moment);
  assert.deepEqual(Array.from(moment.predicted), [0, 0, 0, 2, 0, 0]);
  assert.equal(moment.lambda[1], 0);
});
