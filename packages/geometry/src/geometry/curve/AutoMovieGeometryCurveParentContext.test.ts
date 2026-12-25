import type {
  IAutoMovieCurveBoundary64,
  IAutoMovieCurveBoundaryEdge64,
  IAutoMovieCurveHierarchyFrame64,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieGeometryCurveAssembly64 } from "./AutoMovieGeometryCurveAssembly64";
import { AutoMovieGeometryCurveParentContext } from "./AutoMovieGeometryCurveParentContext";

describe("AutoMovieGeometryCurveParentContext and AutoMovieGeometryCurveAssembly64", (): void => {
  test("resolves hierarchical rigid frames, transforms points/directions, authenticates boundaries and assembles DAGs across scales", (): void => {
    for (const scale of [1e-2, 1, 1e2]) {
      const frames: readonly IAutoMovieCurveHierarchyFrame64[] = [
        {
          bone: "root",
          parent: null,
          // 90-degree rotation around Z: x -> y, y -> -x, z -> z
          rotation: [
            [0, -1, 0],
            [1, 0, 0],
            [0, 0, 1],
          ],
          translationMm: [10 * scale, -5 * scale, 2 * scale],
        },
        {
          bone: "child",
          parent: "root",
          rotation: [
            [1, 0, 0],
            [0, 0, -1],
            [0, 1, 0],
          ],
          translationMm: [3 * scale, 4 * scale, 0],
        },
      ];
      const edges: readonly IAutoMovieCurveBoundaryEdge64[] = [
        {
          id: "seam0",
          ownerRegion: "rA",
          ownerBone: "root",
          consumerRegion: "rB",
          consumerBone: "child",
        },
      ];

      const ctx = new AutoMovieGeometryCurveParentContext(frames, edges);
      const tol: number = 1e-11 * scale;

      // frame() returns independent copy.
      const fRoot = ctx.frame("root");
      assert.equal(fRoot.bone, "root");
      assert.equal(fRoot.parent, null);

      // direction / inverseDirection round-trip on both bones.
      for (const bone of ["root", "child"] as const) {
        const localDir = [1 * scale, -2 * scale, 3 * scale] as const;
        const worldDir = ctx.direction(bone, localDir);
        const backDir = ctx.inverseDirection(bone, worldDir);
        for (let k: number = 0; k < 3; ++k)
          assert.ok(Math.abs(backDir[k]! - localDir[k]!) <= tol);

        const localPt = [2 * scale, 5 * scale, -1 * scale] as const;
        const worldPt = ctx.point(bone, localPt);
        const backPt = ctx.inversePoint(bone, worldPt);
        for (let k: number = 0; k < 3; ++k)
          assert.ok(Math.abs(backPt[k]! - localPt[k]!) <= tol);
      }

      const boundary: IAutoMovieCurveBoundary64 = {
        id: "seam0",
        longitudinalUnit: "mm",
        longitudinalAxis: [0, 1, 0],
        section: {
          type: "cubicBezier",
          name: "seam0",
          unit: "mm",
          closed: true,
          phaseUnit: "turn",
          phaseIntervals: [1],
          spans: [
            [
              [scale, 0, 0],
              [scale, 0, scale],
              [-scale, 0, scale],
              [scale, 0, 0],
            ],
          ],
        },
        fullJ: [[[0, 1, 0], [0, 1, 0], [0, 1, 0], [0, 1, 0]]],
      };
      const token = ctx.publish("rA", "root", boundary);
      const bound = ctx.bind("rB", "child", token);
      assert.equal(bound, token.value);
      assert.ok(Object.isFrozen(bound));

      // Repeated publish and wrong consumer throw.
      assert.throws(() => ctx.publish("rA", "root", boundary));
      assert.throws(() => ctx.bind("rA", "root", token));
      assert.throws(() => ctx.point("missing", [0, 0, 0]));
      assert.throws(() => ctx.direction("missing", [1, 0, 0]));
      assert.throws(() => ctx.inversePoint("missing", [0, 0, 0]));
      assert.throws(() => ctx.inverseDirection("missing", [1, 0, 0]));
      assert.throws(() => ctx.frame("missing"));

      // AutoMovieGeometryCurveAssembly64.generate executes owner before consumer.
      const order: string[] = [];
      const assembled = AutoMovieGeometryCurveAssembly64.generate({
        frames,
        edges,
        factories: [
          {
            region: "rB",
            construct(_owner, upstream) {
              order.push("rB");
              assert.ok(upstream.has("seam0"));
              return { boundaries: [] };
            },
          },
          {
            region: "rA",
            construct() {
              order.push("rA");
              return { boundaries: [{ bone: "root", value: boundary }] };
            },
          },
        ],
      });
      assert.deepEqual(order, ["rA", "rB"]);
      assert.equal(assembled.operators.get("seam0")?.value.id, "seam0");
    }

    // Invalid frames (reflected / NaN) and cyclic assemblies throw.
    assert.throws(
      () =>
        new AutoMovieGeometryCurveParentContext(
          [
            {
              bone: "bad",
              parent: null,
              rotation: [
                [-1, 0, 0],
                [0, 1, 0],
                [0, 0, 1],
              ],
              translationMm: [0, 0, 0],
            },
          ],
          [],
        ),
    );
    assert.throws(
      () =>
        new AutoMovieGeometryCurveParentContext(
          [
            {
              bone: "nan",
              parent: null,
              rotation: [
                [Number.NaN, 0, 0],
                [0, 1, 0],
                [0, 0, 1],
              ],
              translationMm: [0, 0, 0],
            },
          ],
          [],
        ),
    );
    assert.throws(() =>
      AutoMovieGeometryCurveAssembly64.generate({
        frames: [
          {
            bone: "b",
            parent: null,
            rotation: [
              [1, 0, 0],
              [0, 1, 0],
              [0, 0, 1],
            ],
            translationMm: [0, 0, 0],
          },
        ],
        edges: [
          { id: "e1", ownerRegion: "a", ownerBone: "b", consumerRegion: "b", consumerBone: "b" },
          { id: "e2", ownerRegion: "b", ownerBone: "b", consumerRegion: "a", consumerBone: "b" },
        ],
        factories: [
          { region: "a", construct: () => ({ boundaries: [] }) },
          { region: "b", construct: () => ({ boundaries: [] }) },
        ],
      }),
    );
  });
});
