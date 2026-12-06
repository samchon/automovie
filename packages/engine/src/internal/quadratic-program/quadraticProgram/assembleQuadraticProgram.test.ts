import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { QUADRATIC_INFINITY } from "../QUADRATIC_INFINITY";
import { assembleQuadraticProgram } from "./assembleQuadraticProgram";

describe("assembleQuadraticProgram", () => {
  test("lays rows out by column in ascending row order", () => {
    const diagonal = [1, 1, 1];
    const linear = [0, 0, 0];
    const program = assembleQuadraticProgram({
      diagonal,
      linear,
      rows: [
        { indices: [2, 0], weights: [5, 6], lower: 1, upper: null },
        { indices: [0], weights: [0], lower: null, upper: 3 },
      ],
    });
    // Column 0 holds rows 0 and 1, column 1 nothing, column 2 row 0.
    assert.deepEqual(program.columns, [0, 2, 2, 3]);
    assert.deepEqual(program.rowIndices, [0, 1, 0]);
    assert.deepEqual(program.values, [6, 0, 5]);
    assert.deepEqual(program.lower, [1, -QUADRATIC_INFINITY]);
    assert.deepEqual(program.upper, [QUADRATIC_INFINITY, 3]);
    assert.equal(program.diagonal, diagonal);
    assert.equal(program.linear, linear);
  });

  test("rejects a row that repeats a variable", () => {
    assert.throws(
      () =>
        assembleQuadraticProgram({
          diagonal: [1, 1],
          linear: [0, 0],
          rows: [{ indices: [1, 1], weights: [1, 1], lower: 0, upper: 1 }],
        }),
      /unique in-range integer indices/,
    );
  });
});
