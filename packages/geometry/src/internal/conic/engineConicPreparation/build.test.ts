import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { NUMBER } from "../engineConicFieldJet/NUMBER";
import { build } from "./build";
import type { Own } from "./Own";
import { policy } from "./policy";
import type { IAutoMovieConicFieldJet } from "../../../geometry/curve/IAutoMovieConicFieldJet";
import type { IAutoMovieViewConic } from "../../../geometry/loft/IAutoMovieViewConic";

describe("conic quarter build work", () => {
  // Exact ellipse ends equal their shared curvature; uneven shoulders keep active ends.
  const cases: readonly { label: string; extents: number[]; shoulders: number[] }[] = [
    { label: "ellipse", extents: [3, 2, 3, 2], shoulders: Array(4).fill(Math.SQRT2 - 1) },
    { label: "asymmetric", extents: [3, 2, 4, 1], shoulders: [0.2, 0.4, 0.6, 0.3] },
  ];

  test("computes each endpoint curvature once and reuses it for the quarter ends", (): void => {
    for (const { label, extents, shoulders } of cases) {
      // One endpoint curvature reads constant 2 once; an active end reads it once more.
      const counter = { doubles: 0 };
      const ops: IAutoMovieConicFieldJet.IAlgebra<number> = counting(counter);
      const own: Own<number> = { before: [], after: [] };
      const shared: number[] = policy(ops, extents, shoulders, own);
      assert.equal(counter.doubles, 8, `${label} policy`);

      counter.doubles = 0;
      const reused: IAutoMovieViewConic.ICurve = build(ops, extents, shoulders, shared, own);
      assert.equal(reused.failure, null, label);
      assert.equal(counter.doubles, active(reused), `${label} reused ends`);

      counter.doubles = 0;
      const generic: IAutoMovieViewConic.ICurve = build(ops, extents, shoulders, shared, null);
      assert.equal(counter.doubles, 8 + active(generic), `${label} generic ends`);
      assert.deepEqual(reused, generic, label);
    }
  });

  test("keeps no active end on the ellipse and at least one on the asymmetric section", (): void => {
    const ops: IAutoMovieConicFieldJet.IAlgebra<number> = NUMBER;
    const counts: number[] = cases.map(({ extents, shoulders }): number => {
      const own: Own<number> = { before: [], after: [] };
      return active(build(ops, extents, shoulders, policy(ops, extents, shoulders, own), own));
    });
    assert.equal(counts[0], 0);
    assert.ok(counts[1]! > 0);
  });
});

function counting(counter: { doubles: number }): IAutoMovieConicFieldJet.IAlgebra<number> {
  const ops: IAutoMovieConicFieldJet.IAlgebra<number> = NUMBER;
  return {
    ...ops,
    constant: (value: number): number => {
      if (value === 2) counter.doubles++;
      return ops.constant(value);
    },
  };
}

function active(curve: IAutoMovieViewConic.ICurve): number {
  return curve.quarters.reduce(
    (sum: number, quarter: IAutoMovieViewConic.IQuarter): number =>
      sum + (quarter.start === null ? 0 : 1) + (quarter.end === null ? 0 : 1),
    0,
  );
}
