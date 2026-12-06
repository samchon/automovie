import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareJacobian } from "./prepareJacobian";

// A linear residual (3a - b, 2b): its Jacobian is [[3, -1], [0, 2]].
function residual([a, b]: readonly number[]): number[] {
  return [3 * a! - b!, 2 * b!];
}
const free = (x: readonly number[]): number[] => [...x];

function close(actual: number[][], expected: number[][]): void {
  assert.equal(actual.length, expected.length);
  for (const [r, row] of expected.entries())
    for (const [c, value] of row.entries())
      assert.ok(Math.abs(actual[r]![c]! - value) <= 1e-9, `[${r}][${c}]: received ${actual[r]![c]}, expected ${value}`);
}

describe("prepareJacobian", () => {
  test("differences each variable centrally into rows of residuals", () => {
    close(prepareJacobian(2, free, 0.01)(residual, [0.3, -0.4]), [
      [3, -1],
      [0, 2],
    ]);
  });

  test("takes an analytic column where given and probes only the others", () => {
    let calls = 0;
    const counted = (x: readonly number[]): number[] => {
      ++calls;
      return residual(x);
    };
    close(prepareJacobian(2, free, 0.01)(counted, [0.3, -0.4], [undefined, [7, 8]]), [
      [3, 7],
      [0, 8],
    ]);
    assert.equal(calls, 2);
  });

  test("differences across the projected span when a bound clips the probe", () => {
    const seen: number[][] = [];
    const clipped = (x: readonly number[]): number[] => x.map((value: number): number => Math.max(0, Math.min(1, value)));
    const recorded = (x: readonly number[]): number[] => {
      seen.push([...x]);
      return residual(x);
    };
    close(prepareJacobian(2, clipped, 0.1)(recorded, [1, 0.5], [undefined, [0, 0]]), [
      [3, 0],
      [0, 0],
    ]);
    assert.deepEqual(seen[0], [1, 0.5]);
  });

  test("gives a zero column for a variable the projection pins", () => {
    const pinned = (x: readonly number[]): number[] => [1, x[1]!];
    close(prepareJacobian(2, pinned, 0.1)(residual, [1, 0.5]), [
      [0, -1],
      [0, 2],
    ]);
  });
});
