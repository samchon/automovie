import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { resolveMomentumPrincipal } from "./resolveMomentumPrincipal";

describe("resolveMomentumPrincipal", (): void => {
  test("keeps the moments of a diagonal tensor", (): void => {
    const frame = resolveMomentumPrincipal([
      [3, 0, 0],
      [0, 1, 0],
      [0, 0, 2],
    ]);
    const moments = [frame.moments.x, frame.moments.y, frame.moments.z].sort((a, b) => a - b);
    assert.deepEqual(
      moments.map((m) => Math.round(m * 1e12) / 1e12),
      [1, 2, 3],
    );
  });

  test("conserves the trace of a coupled tensor", (): void => {
    const frame = resolveMomentumPrincipal([
      [2, 1, 0],
      [1, 2, 0],
      [0, 0, 5],
    ]);
    // Eigenvalues of [[2,1],[1,2]] are 1 and 3; the third axis stays at 5.
    const moments = [frame.moments.x, frame.moments.y, frame.moments.z].sort((a, b) => a - b);
    assert.ok(Math.abs(moments[0]! - 1) <= 1e-9 && Math.abs(moments[1]! - 3) <= 1e-9 && Math.abs(moments[2]! - 5) <= 1e-9);
  });
});
