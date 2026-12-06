import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareWriteArticulation } from "./prepareWriteArticulation";

describe("prepareWriteArticulation", () => {
  test("writes x, y, z, w into the four cells of its row only", () => {
    const rows: Float64Array = new Float64Array(12);
    prepareWriteArticulation(1)(rows, { x: 0.5, y: -0.5, z: 0.25, w: 0.75 });
    assert.deepEqual([...rows], [0, 0, 0, 0, 0.5, -0.5, 0.25, 0.75, 0, 0, 0, 0]);
  });

  test("discards the write of a negative row", () => {
    const rows: Float64Array = new Float64Array(4);
    prepareWriteArticulation(-1)(rows, { x: 1, y: 1, z: 1, w: 1 });
    assert.deepEqual([...rows], [0, 0, 0, 0]);
  });
});
