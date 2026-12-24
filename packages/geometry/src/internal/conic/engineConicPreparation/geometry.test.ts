import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { NUMBER } from "../engineConicFieldJet/NUMBER";
import { curvatures } from "./curvatures";
import { geometry } from "./geometry";
import type { IAutoMovieConicFieldJet } from "../../../geometry/curve/IAutoMovieConicFieldJet";
import type { IAutoMovieViewConic } from "../../../geometry/loft/IAutoMovieViewConic";

describe("generic conic preparation", () => {
  const extents: readonly number[] = [1, 2, 3, 4];
  const shoulders: readonly number[] = [0.5, 0.5, 0.5, 0.5];

  test("passes a callback's original thrown value through the curvatures unchanged", (): void => {
    for (const original of [new Error("owned algebra failure"), undefined]) {
      let caught: unknown = "none";
      try {
        curvatures(
          {
            ...NUMBER,
            value: (): number => {
              throw original;
            },
          },
          extents,
          shoulders,
        );
      } catch (error: unknown) {
        caught = error;
      }
      assert.equal(caught, original);
    }
  });

  test("refuses a nonpositive shared curvature before any end arithmetic", (): void => {
    const curve: IAutoMovieViewConic.ICurve = geometry(
      { ...NUMBER, divide: (): number => assert.fail("End arithmetic must not precede admission") },
      extents,
      shoulders,
      [0, 1, 1, 1],
    );
    assert.notEqual(curve.failure, null);
  });

  test("evaluates both ends of a quarter before naming the first refusal", (): void => {
    let divisions: number = 0;
    const ops: IAutoMovieConicFieldJet.IAlgebra<number> = {
      ...NUMBER,
      divide: (a: number, b: number): number => {
        divisions++;
        return a / b;
      },
    };
    const refused: IAutoMovieViewConic.ICurve = geometry(ops, extents, shoulders, [1000, 1000, 1000, 1000]);
    // Each end's own curvature divides once in the weight and once in the formula.
    assert.equal(divisions, 4);
    assert.ok(refused.failure?.startsWith("quarter 0: G2 conic end needs"), refused.failure ?? "no failure");
  });
});
