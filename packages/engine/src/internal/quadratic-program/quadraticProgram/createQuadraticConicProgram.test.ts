import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { createQuadraticConicProgram } from "./createQuadraticConicProgram";

describe("createQuadraticConicProgram", () => {
  test("expands interval rows into an equality and one-sided cone rows", () => {
    // Rows: 0 equality at 1; 1 interval [-2, 3]; 2 upper-only 5; 3 free (dropped).
    // Cone rows: (0, +, 1), (1, +, 3), (1, -, 2), (2, +, 5); the lower side negates A and b.
    assert.deepEqual(
      createQuadraticConicProgram({
        diagonal: [1, 2],
        linear: [3, -4],
        columns: [0, 2, 4],
        rowIndices: [0, 1, 1, 2],
        values: [10, 20, 30, 40],
        lower: [1, -2, -1e30, -1e30],
        upper: [1, 3, 5, 1e30],
      }),
      {
        n: 2,
        m: 4,
        equalities: 1,
        p: Float64Array.of(1, 2),
        q: Float64Array.of(3, -4),
        b: Float64Array.of(1, 3, 2, 5),
        columns: Int32Array.of(0, 3, 6),
        rows: Int32Array.of(0, 1, 2, 1, 2, 3),
        values: Float64Array.of(10, 20, -20, 30, -30, 40),
        originalRows: Int32Array.of(0, 1, 1, 2),
        signs: Float64Array.of(1, 1, -1, 1),
        d: Float64Array.of(1, 1),
        e: Float64Array.of(1, 1, 1, 1),
        c: 1,
        normq: 4,
        normb: 5,
      },
    );
  });

  test("puts every equality before the inequality sides", () => {
    const program = createQuadraticConicProgram({
      diagonal: [1],
      linear: [0],
      columns: [0, 2],
      rowIndices: [0, 1],
      values: [1, 1],
      lower: [0, 7],
      upper: [1, 7],
    });
    assert.equal(program.equalities, 1);
    assert.deepEqual(Array.from(program.originalRows), [1, 0, 0]);
    assert.deepEqual(Array.from(program.b), [7, 1, -0]);
  });
});
