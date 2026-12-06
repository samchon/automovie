import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import { solveDenseActiveSet } from "./solveDenseActiveSet";

describe("solveDenseActiveSet", () => {
  const quadratic: readonly number[][] = [[2, 1], [1, 2]];

  it("minimizes a coupled quadratic with an active and a slack row", () => {
    // At (1, 2), Hx - h is (-2, 0), opposing the active row x <= 1 (KKT).
    const result = solveDenseActiveSet({
      quadratic,
      linear: [6, 5],
      rows: [{ a: [1, 0], b: 1 }, { a: [1, 1], b: 4 }],
    });
    assert.ok(result);
    assert.equal(result.length, 2);
    close(result[0]!, 1);
    close(result[1]!, 2);
  });

  it("satisfies two coupled active rows in four coordinates", () => {
    // At (1, 2, 3, 4), Hx - h equals minus twice the first row minus three times the second.
    const result = solveDenseActiveSet({
      quadratic: [[2, 1, 0, 0], [1, 2, 0, 0], [0, 0, 3, 1], [0, 0, 1, 2]],
      linear: [6, 8, 15, 14],
      rows: [
        { a: [1, 0, 1, 0], b: 4 },
        { a: [0, 1, 0, 1], b: 6 },
        { a: [1, 1, 0, 0], b: 4 },
      ],
    });
    assert.ok(result);
    assert.equal(result.length, 4);
    result.forEach((coordinate, index) => close(coordinate, index + 1));
  });

  it("refuses infeasible rows and an indefinite objective", () => {
    assert.equal(
      solveDenseActiveSet({
        quadratic,
        linear: [0, 0],
        rows: [{ a: [1, 0], b: -1 }, { a: [-1, 0], b: -1 }],
      }),
      null,
    );
    assert.equal(
      solveDenseActiveSet({ quadratic: [[1, 0], [0, -1]], linear: [0, 0], rows: [] }),
      null,
    );
  });
});

function close(actual: number, expected: number): void {
  assert.ok(Math.abs(actual - expected) <= 1e-12, `${actual} vs ${expected}`);
}
