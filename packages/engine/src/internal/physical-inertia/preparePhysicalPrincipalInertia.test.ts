import type { IAutoMovieQuaternion } from "@automovie/interface";

import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import { preparePhysicalPrincipalInertia } from "./preparePhysicalPrincipalInertia";

const H: number = Math.SQRT1_2;

function close(actual: readonly number[], expected: readonly number[]): void {
  for (const [k, value] of actual.entries())
    assert.ok(Math.abs(value - expected[k]!) <= 1e-12, `entry ${k}: ${value} vs ${expected[k]}`);
}

describe("preparePhysicalPrincipalInertia", () => {
  const turn = preparePhysicalPrincipalInertia({ inertia: { x: 1, y: 2, z: 4 } });

  it("returns the principal moments on the diagonal at the identity", () => {
    assert.deepEqual(turn({ x: 0, y: 0, z: 0, w: 1 }), [1, 0, 0, 0, 2, 0, 0, 0, 4]);
  });

  it("swaps the x and y moments under a quarter turn about z", () => {
    close(turn({ x: 0, y: 0, z: H, w: H }), [2, 0, 0, 0, 1, 0, 0, 0, 4]);
  });

  it("keeps the trace and symmetry under any rotation (R I Rᵀ)", () => {
    const q: IAutoMovieQuaternion = { x: 0.2, y: -0.4, z: 0.1, w: Math.sqrt(1 - 0.21) };
    const e = turn(q);
    assert.ok(Math.abs(e[0] + e[4] + e[8] - 7) <= 1e-12);
    assert.ok(Math.abs(e[1] - e[3]) <= 1e-15 && Math.abs(e[2] - e[6]) <= 1e-15 && Math.abs(e[5] - e[7]) <= 1e-15);
  });

  it("reads the moments once, at preparation", () => {
    let reads: number = 0;
    const part = { inertia: { get x() { ++reads; return 1; }, y: 2, z: 4 } };
    const read = preparePhysicalPrincipalInertia(part);
    read({ x: 0, y: 0, z: 0, w: 1 });
    read({ x: 0, y: 0, z: H, w: H });
    assert.equal(reads, 1);
  });
});
