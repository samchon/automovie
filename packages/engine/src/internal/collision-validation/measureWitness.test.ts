import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { ISweepSample } from "./ISweepSample";
import { measureWitness } from "./measureWitness";
import { samplePoint } from "./samplePoint";

const still = (p: IAutoMovieVector3) => samplePoint(p, p, 0);
// A crossing pair: the first axis along x, the second rising from just above it.
const middle: ISweepSample = {
  at: 0.5,
  first: [still({ x: 0, y: 0, z: 0 }), still({ x: 2, y: 0, z: 0 })],
  second: [still({ x: 1, y: 0.05, z: 0 }), still({ x: 1, y: 1, z: 0 })],
};
const nearest = {
  pointA: { x: 1, y: 0, z: 0 },
  pointB: { x: 1, y: 0.05, z: 0 },
  distance: 0.05,
};

describe("measureWitness", (): void => {
  test("certifies a sampled gap below the lower depth bound", (): void => {
    const witness = measureWitness(middle, nearest, 0.1, 0.2, 0.5);
    assert.ok(witness !== null);
    assert.ok(Math.abs(witness.separation - (0.05 - 0.2)) < 1e-15);
    assert.deepEqual(witness.point, { x: 1, y: 0.025, z: 0 });
  });

  test("refuses when the certified gap reaches the bound", (): void => {
    assert.equal(measureWitness(middle, nearest, 0.04, 0.2, 0.5), null);
  });

  test("refuses a nonpositive lower bound", (): void => {
    assert.equal(measureWitness(middle, nearest, 0, 0.2, 0.5), null);
  });
});
