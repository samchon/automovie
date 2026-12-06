import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareSolveSoftBodyCompliantSweep } from "./prepareSolveSoftBodyCompliantSweep";

/** A 2 x 1 strip, its second particle stretched to 2 m from the first. */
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

test("projects the lattice's present edge from its rest buffer", () => {
  // Slots 1 and 12 hold the one structural edge at rest 1; a stiff edge splits
  // the 1 m stretch between two equal masses.
  const rest: Float64Array = new Float64Array(24).fill(-1);
  rest[1] = 1;
  rest[12] = 1;
  const moment = stretched();
  prepareSolveSoftBodyCompliantSweep({
    columns: 2,
    rows: 1,
    restLength: rest,
    compliance: [0, 0, 0],
    dt: 0.1,
  })(moment);
  assert.deepEqual(Array.from(moment.predicted), [0.5, 0, 0, 1.5, 0, 0]);
  assert.equal(moment.lambda[1], -0.5);
});

test("passes the compliance and step to the sweep", () => {
  // alpha~ = 0.25 / 0.5^2 = 1, so delta = -1 / (1 + 1 + 1).
  const rest: Float64Array = new Float64Array(24).fill(-1);
  rest[1] = 1;
  rest[12] = 1;
  const moment = stretched();
  prepareSolveSoftBodyCompliantSweep({
    columns: 2,
    rows: 1,
    restLength: rest,
    compliance: [0.25, 0, 0],
    dt: 0.5,
  })(moment);
  assert.equal(moment.lambda[1], -1 / 3);
});

test("moves nothing through an absent edge", () => {
  const moment = stretched();
  prepareSolveSoftBodyCompliantSweep({
    columns: 2,
    rows: 1,
    restLength: new Float64Array(24).fill(-1),
    compliance: [0, 0, 0],
    dt: 0.1,
  })(moment);
  assert.deepEqual(Array.from(moment.predicted), [0, 0, 0, 2, 0, 0]);
});
