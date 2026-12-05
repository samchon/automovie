import type { IAutoMovieHumanSeamConstruction } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { humanSeamExact } from "./humanSeamExact";

describe("humanSeamExact", () => {
  test("scales the gap with the part and the curvature inversely, keeping the angle", () => {
    assert.deepEqual(humanSeamExact(1), { gap: 1e-9, angle: 1e-9, curvature: 1e-9 });
    const scaled: IAutoMovieHumanSeamConstruction.ITolerance = humanSeamExact(100);
    assert.equal(scaled.angle, 1e-9);
    assert.ok(Math.abs(scaled.gap - 1e-7) < 1e-22);
    assert.ok(Math.abs(scaled.curvature - 1e-11) < 1e-26);
  });
});
