import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { QUADRUPED_BARREL_SIDES } from "./QUADRUPED_BARREL_SIDES";
import { vertexQuadrupedBarrel } from "./vertexQuadrupedBarrel";

describe("vertexQuadrupedBarrel", (): void => {
  test("puts both flanks, the back and the belly exactly on vertices", (): void => {
    const quarter: number = QUADRUPED_BARREL_SIDES / 4;
    assert.deepEqual(vertexQuadrupedBarrel(0), { across: 1, along: 0 });
    assert.deepEqual(vertexQuadrupedBarrel(quarter), { across: -0, along: 1 });
    assert.deepEqual(vertexQuadrupedBarrel(2 * quarter), { across: -1, along: -0 });
    assert.deepEqual(vertexQuadrupedBarrel(3 * quarter), { across: 0, along: -1 });
  });

  test("steps evenly round the unit circle", (): void => {
    for (let j: number = 0; j < QUADRUPED_BARREL_SIDES; j++) {
      const angle: number = (2 * Math.PI * j) / QUADRUPED_BARREL_SIDES;
      const unit = vertexQuadrupedBarrel(j);
      assert.ok(Math.abs(unit.across - Math.cos(angle)) < 1e-15, `${j}`);
      assert.ok(Math.abs(unit.along - Math.sin(angle)) < 1e-15, `${j}`);
    }
  });
});
