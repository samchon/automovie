import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { softCordParticleDistance } from "./softCordParticleDistance";

test("measures the distance between two particles of a buffer", () => {
  const x: Float64Array = Float64Array.from([1, 1, 1, 3, 4, 12, 0, 0, 0]);
  assert.equal(softCordParticleDistance(x, 1, 2), 13);
  assert.equal(softCordParticleDistance(x, 2, 1), 13);
  assert.equal(softCordParticleDistance(x, 0, 0), 0);
});
