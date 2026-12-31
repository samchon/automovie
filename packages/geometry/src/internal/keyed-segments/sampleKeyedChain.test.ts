import type {
  IAutoMovieKeyedChain,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { extrudedForms } from "../model-form/extrudedForms";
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

  test("an outline of 1e-7 m and one of 1 km keep their points and name the segment of every side", (): void => {
    // A square whose right side is an arc of two chords that starts where the bottom ends.
    const outline = (size: number, miss: number): IAutoMovieKeyedChain => ({
      start: { x: 0, y: 0 },
      segments: [
        { type: "line", key: "bottom", to: { x: size, y: miss } },
        { type: "arc", key: "right", center: { x: size, y: size / 2 }, radii: { x: size / 2, y: size / 2 }, from: -90, to: 90, segments: 2 },
        { type: "line", key: "top", to: { x: 0, y: size } },
        { type: "line", key: "left", to: { x: 0, y: 0 } },
      ],
    });
    for (const size of [1e-7, 1, 1000]) {
      const { points, faults } = sampleKeyedChain(outline(size, 0));
      assert.deepEqual(faults, []);
      const expected: readonly (readonly [number, number])[] = [[0, 0], [1, 0], [1.5, 0.5], [1, 1], [0, 1]];
      assert.equal(points.length, expected.length);
      for (const [i, [x, y]] of expected.entries())
        assert.ok(Math.hypot(points[i]!.x - x * size, points[i]!.y - y * size) <= 1e-12 * size);

      // The bottom misses the start of the arc by a tenth of the side, which the outline keeps as it is.
      for (const miss of [0, size / 10]) {
        const cells = extrudedForms({ type: "extrusion", depth: size, outer: [], keyedOuter: outline(size, miss) }, (field, reason) => {
          throw new Error(`${field}: ${reason}`);
        });
        const sides: Map<string, Set<string>> = new Map();
        for (const { geometry, faceGroups } of cells) {
          assert.ok(geometry.type === "mesh");
          const { positions, indices } = geometry.mesh;
          assert.ok(faceGroups && indices);
          // Every triangle of the outline belongs to a segment or to a cap.
          assert.equal(faceGroups.reduce((sum, { count }) => sum + count, 0), indices.length);
          for (const { face, start, count } of faceGroups) {
            const places: Set<string> = sides.get(face) ?? new Set();
            sides.set(face, places);
            for (const v of indices.slice(start, start + count))
              places.add([0, 1].map((k) => (Math.round((20 * positions[3 * v + k]!) / size) / 20 + 0).toFixed(2)).join());
          }
        }
        const end: string = miss === 0 ? "1.00,0.00" : "1.00,0.10";
        assert.deepEqual([...sides.get("bottom")!].sort(), ["0.00,0.00", end].sort());
        for (const place of ["1.00,1.00", "1.50,0.50"]) assert.ok(sides.get("right")!.has(place));
        assert.deepEqual([...sides.get("top")!].sort(), ["0.00,1.00", "1.00,1.00"]);
        assert.deepEqual([...sides.get("left")!].sort(), ["0.00,0.00", "0.00,1.00"]);
        assert.ok(sides.has("front") && sides.has("back"));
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
