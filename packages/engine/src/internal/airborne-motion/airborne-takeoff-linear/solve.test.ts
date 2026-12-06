import { nclose } from "../../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { solve } from "./solve";

describe("solve", () => {
  test("solves a row-major three-by-three system without touching its inputs", () => {
    // x + 2y = 5, 3y + z = 9, x + z = 4 has the solution (1, 2, 3).
    const a = [
      [1, 2, 0],
      [0, 3, 1],
      [1, 0, 1],
    ];
    const b = [5, 9, 4];
    const x = solve(a, b)!;
    for (const [index, want] of [1, 2, 3].entries()) assert.ok(nclose(x[index]!, want, 1e-14), `${x}`);
    assert.deepEqual(a, [
      [1, 2, 0],
      [0, 3, 1],
      [1, 0, 1],
    ]);
    assert.deepEqual(b, [5, 9, 4]);
  });

  test("reads rows, not columns", () => {
    // Its transpose has the different solution of x + 2z = 1, 2x + 3y = 2, y + z = 3.
    const x = solve([[1, 0, 2], [2, 3, 0], [0, 1, 1]], [1, 2, 3])!;
    assert.ok(nclose(x[0]! + 2 * x[2]!, 1, 1e-14) && nclose(2 * x[0]! + 3 * x[1]!, 2, 1e-14) && nclose(x[1]! + x[2]!, 3, 1e-14));
  });

  test("refuses a singular matrix", () => {
    assert.equal(solve([[1, 2, 3], [2, 4, 6], [0, 1, 1]], [1, 2, 3]), null);
  });
});
