import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { softBodyParticleDistance } from "./softBodyParticleDistance";

test("measures the distance between two packed particles either way", () => {
  const values: number[] = [9, 9, 9, 1, 2, 3, 4, 6, 15];
  assert.equal(softBodyParticleDistance(values, 1, 2), 13);
  assert.equal(softBodyParticleDistance(values, 2, 1), 13);
  assert.equal(softBodyParticleDistance(Float64Array.from(values), 1, 1), 0);
});
