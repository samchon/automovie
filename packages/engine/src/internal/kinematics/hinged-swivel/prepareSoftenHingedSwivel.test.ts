import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareSoftenHingedSwivel } from "./prepareSoftenHingedSwivel";

const ORIGIN: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

function near(actual: number, expected: number, tolerance = 1e-12): void {
  assert.ok(Math.abs(actual - expected) <= tolerance, `received ${actual}, expected ${expected}`);
}

describe("prepareSoftenHingedSwivel", () => {
  test("leaves a goal inside the soft radius and eases one beyond it toward full reach", () => {
    const soften = prepareSoftenHingedSwivel(1, 1, 0.9);
    const nearGoal = { x: 0, y: 1.5, z: 0 };
    assert.deepEqual(soften(ORIGIN, nearGoal), nearGoal);
    const far = soften(ORIGIN, { x: 0, y: 0, z: 1.9 });
    near(far.x, 0);
    near(far.y, 0);
    near(far.z, 1.8 + 0.2 * (1 - 81 / 3.5 ** 4));
  });
});
