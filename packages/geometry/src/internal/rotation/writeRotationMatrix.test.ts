import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { rotateVector } from "./quaternion/rotateVector";
import { writeRotationMatrix } from "./writeRotationMatrix";

describe("writeRotationMatrix", () => {
  test("a third of a turn about the diagonal of a cube passes each axis to the next", () => {
    const out: Float64Array = new Float64Array(9);
    writeRotationMatrix(out, 0.5, 0.5, 0.5, 0.5);
    assert.deepEqual([...out], [0, 0, 1, 1, 0, 0, 0, 1, 0]);
  });

  test("its columns are the turned axes", () => {
    // 0.1² + 0.5² + 0.5² + 0.7² = 1.
    const turn = { x: 0.1, y: -0.5, z: 0.5, w: 0.7 };
    const out: Float64Array = new Float64Array(9);
    writeRotationMatrix(out, turn.x, turn.y, turn.z, turn.w);
    const axes = [{ x: 1, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }, { x: 0, y: 0, z: 1 }];
    for (const [column, axis] of axes.entries()) {
      const { x, y, z } = rotateVector(turn, axis);
      for (const [row, value] of [x, y, z].entries())
        assert.ok(Math.abs(out[3 * row + column]! - value) <= 1e-15, `${row}, ${column}`);
    }
  });
});
