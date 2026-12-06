import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { taperTerrainShoulder } from "./taperTerrainShoulder";

test("weighs the grade fully inside its shoulder and not at all beyond it", (): void => {
  assert.equal(taperTerrainShoulder(-1), 1);
  assert.equal(taperTerrainShoulder(0), 1);
  assert.equal(taperTerrainShoulder(1), 0);
  assert.equal(taperTerrainShoulder(2), 0);
});

test("falls as the smoothstep complement, symmetric about the shoulder's middle", (): void => {
  assert.equal(taperTerrainShoulder(0.5), 0.5);
  // 1 - (0.25² (3 - 0.5)) = 1 - 0.15625.
  assert.equal(taperTerrainShoulder(0.25), 0.84375);
  assert.equal(taperTerrainShoulder(0.75), 1 - taperTerrainShoulder(0.25));
});
