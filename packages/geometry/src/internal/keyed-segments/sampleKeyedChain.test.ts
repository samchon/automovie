import type {
  IAutoMovieKeyedChain,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { evaluateLawExpression } from "./evaluateLawExpression";
import { prepareLawExpression } from "./prepareLawExpression";
import { sampleKeyedChain } from "./sampleKeyedChain";

describe("prepareLawExpression and sampleKeyedChain", (): void => {
  test("constant-folds subexpressions once and matches evaluateLawExpression bit-for-bit across rad and deg", (): void => {
    const exprs: readonly IAutoMovieModelDeclaration.IExpression<string>[] = [
      {
        operator: "+",
        left: { function: "cos", of: { operator: "/", left: Math.PI, right: 4 } },
        right: {
          operator: "*",
          left: { function: "sin", of: { dimension: "t" } },
          right: { operator: "+", left: 2, right: { function: "sqrt", of: 9 } },
        },
      },
      {
        operator: "max",
        left: {
          operator: "min",
          left: { operator: "^", left: { dimension: "t" }, right: 2 },
          right: { function: "exp", of: 1 },
        },
        right: {
          operator: "/",
          left: { function: "ln", of: { operator: "+", left: { dimension: "t" }, right: 2 } },
          right: { function: "cbrt", of: 8 },
        },
      },
      {
        operator: ">",
        left: { function: "floor", of: { operator: "*", left: { dimension: "t" }, right: 3 } },
        right: 1,
      },
      {
        operator: "+",
        left: { function: "atan", of: { dimension: "t" } },
        right: { function: "tan", of: { operator: "*", left: { dimension: "t" }, right: 0.25 } },
      },
      {
        operator: "-",
        left: { function: "asin", of: { operator: "*", left: { dimension: "t" }, right: 0.5 } },
        right: { function: "acos", of: { operator: "*", left: { dimension: "t" }, right: 0.5 } },
      },
      // Division by zero and negative sqrt/ln domain guards.
      { operator: "/", left: { dimension: "t" }, right: 0 },
      { operator: "/", left: 1, right: { dimension: "t" } },
      { function: "sqrt", of: { dimension: "t" } },
      { function: "ln", of: { dimension: "t" } },
      // Unknown dimension folds to NaN.
      { dimension: "other" },
    ];
    const samples: readonly number[] = [-1, 0, 0.25, 0.5, 1, 1.5];
    for (const unit of ["rad", "deg"] as const) {
      for (const expr of exprs) {
        const compiled = prepareLawExpression(expr, "t", unit);
        for (const t of samples) {
          const actual: number = compiled(t);
          const expected: number = evaluateLawExpression(expr, "t", t, unit);
          assert.ok(
            Object.is(actual, expected),
            `mismatch for unit=${unit}, t=${t}: got ${actual}, expected ${expected}`,
          );
        }
      }
    }
  });

  test("sampleKeyedChain compiles parametric law AST once independent of segment count", (): void => {
    const astReadsBySteps: number[] = [];
    for (const steps of [64, 128]) {
      let constSubtreeReads: number = 0;
      const constScale: IAutoMovieModelDeclaration.IExpression<string> = {
        operator: "+",
        get left(): number {
          ++constSubtreeReads;
          return 1.5;
        },
        right: 0.5,
      };
      const chain: IAutoMovieKeyedChain = {
        start: { x: 2, y: 0 },
        closed: false,
        segments: [
          {
            type: "law",
            key: "arc",
            parameter: "t",
            from: 0,
            to: Math.PI / 2,
            segments: steps,
            x: { operator: "*", left: constScale, right: { function: "cos", of: { dimension: "t" } } },
            y: { operator: "*", left: constScale, right: { function: "sin", of: { dimension: "t" } } },
          },
        ],
      };
      const sampled = sampleKeyedChain(chain);
      assert.equal(sampled.faults.length, 0);
      assert.equal(sampled.points.length, steps + 1);
      // Verify radius = 2 on every sampled point.
      for (const pt of sampled.points) {
        assert.ok(Math.abs(Math.hypot(pt.x, pt.y) - 2) <= 1e-12);
      }
      // Validate walks x and y once (2 reads), prepareLawExpression compiles x and y once (2 reads):
      // constant O(1) reads independent of `steps` (64 vs 128), vs 2*(steps+1) reads before!
      astReadsBySteps.push(constSubtreeReads);
    }
    assert.equal(
      astReadsBySteps[0],
      astReadsBySteps[1],
      `expected O(1) AST reads across steps=64 and 128, got ${astReadsBySteps.join(",")}`,
    );
    assert.ok(
      astReadsBySteps[0]! <= 4,
      `expected <= 4 AST reads (validate + compile once), got ${astReadsBySteps[0]}`,
    );
  });
});
