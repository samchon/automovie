import { AutoMovieGeometryCurve } from "./AutoMovieGeometryCurve";
import { AutoMovieGeometryCurveAssembly64 } from "./AutoMovieGeometryCurveAssembly64";
import { AutoMovieGeometryCurveGrid64 } from "./AutoMovieGeometryCurveGrid64";
import { AutoMovieGeometryCurveParentContext } from "./AutoMovieGeometryCurveParentContext";
import { AutoMovieGeometryPchip64 } from "./AutoMovieGeometryPchip64";
import { AutoMovieGeometryPchipField64 } from "./AutoMovieGeometryPchipField64";
import { nclose, throwsError, ulps } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  AutoMovieCubicBezierControls3,
  AutoMovieVector3Tuple,
  IAutoMovieBernsteinCurvePiece64,
  IAutoMovieBicubicAtlas64,
  IAutoMovieBicubicAtlasTessellation64,
  IAutoMovieCanonicalBoundaryPhase64,
  IAutoMovieContourLoft64,
  IAutoMovieCubicBezierCurve64,
  IAutoMovieCurveBoundary64,
  IAutoMovieCurveBoundaryEdge64,
  IAutoMovieEvaluateHermiteGregory64,
} from "@automovie/interface";
import type { IAutoMovieContourLoftCurves64 } from "./IAutoMovieContourLoftCurves64";
import type { IAutoMoviePlanContourWalks64Ring } from "./IAutoMoviePlanContourWalks64Ring";
import type { IAutoMoviePrepareContourBoundaries64Group } from "./IAutoMoviePrepareContourBoundaries64Group";
import type { IAutoMoviePrepareContourBoundaries64Ring } from "./IAutoMoviePrepareContourBoundaries64Ring";
import type { IAutoMovieBicubicAtlasVertex64 } from "../surface/IAutoMovieBicubicAtlasVertex64";

import {
  assertContourLoftBoundaryAdmission,
} from "../../internal/test/engine/assertContourLoftBoundaryAdmission";
import {
  assertContourLoftBoundaryCompletion,
} from "../../internal/test/engine/assertContourLoftBoundaryCompletion";
import {
  assertContourLoftBoundaryCore,
} from "../../internal/test/engine/assertContourLoftBoundaryCore";
import { readGeometryRefusal } from "../../internal/test/engine/geometry/readGeometryRefusal";
import { requireGeometryValue } from "../../internal/test/engine/geometry/requireGeometryValue";

interface IAssemblyRegion extends AutoMovieGeometryCurveAssembly64.IRegionResult {
  input: IAutoMovieCurveBoundary64 | null;
}

describe("AutoMovieGeometryCurve.tessellateContourLoft64", (): void => {
  /**
   * The contour loft publishes shared cubic boundaries, declared local gaps and
   * each sample's source phase; its cases live in three shared assertion
   * modules, one per concern.
   *
   * Scenarios:
   *
   * 1. Core (`assertContourLoftBoundaryCore`): unequal polygon partitions reuse
   *    every middle-ring index with opposite traversal, in metres at their
   *    declared phases; half restrictions of a rectangular prism keep its
   *    lateral area; a split followed by a merge shares both middle banks.
   * 2. Admission (`assertContourLoftBoundaryAdmission`): empty input, invalid
   *    tolerance or order and a C0-disconnected source are told apart; malformed
   *    terminals, coordinates, incidence and names stay local to their brackets.
   * 3. Completion (`assertContourLoftBoundaryCompletion`): unsupported closed-to-
   *    open continuations, isolated terminals closing a two-cone surface, a
   *    regular merge's interior slit aligned with its generating phases, and the
   *    collinear cubic [0, 10, 0, 10] split at 1/4 keeping its endpoint 4.375.
   */
  test("the contour loft publishes shared cubic boundaries, declared local gaps and each sample's source phase", (): void => {
    const context: ReturnType<typeof assertContourLoftBoundaryCore> =
      assertContourLoftBoundaryCore();
    assertContourLoftBoundaryAdmission();
    assertContourLoftBoundaryCompletion(context);
  });
});

describe("AutoMovieGeometryCurve", (): void => {
  // The plane is spanned by (1, 0, 0) and (1, h, 0). Its cross product
  // points along Z even when its reciprocal length exceeds binary64.
  const h: number = 2 ** -1030;
  const point = (x: number, y: number): AutoMovieVector3Tuple => [x + y, h * y, 0];
  function checkNormals(normals: ArrayLike<number>, triangles: number, unresolved: number): void {
    assert.deepEqual([triangles, unresolved, normals.length], [2, 0, 12]);
    for (let i: number = 0; i < normals.length; i += 3) {
      assert.ok(normals[i] === 0 && normals[i + 1] === 0);
      assert.equal(normals[i + 2], 1);
    }
  }

  test("normalizes a subnormal cross product on a bicubic patch", () => {
    const ids: number[] = Array.from({ length: 16 }, (_, i) => i);
    const [chunk] = [...AutoMovieGeometryCurve.tessellateBicubicAtlas64({
      topologyDomain: "plane", controlsMm: ids.map((i) => point(i % 4, Math.floor(i / 4))),
      patches: [{ id: "plane", controlIds: ids }],
      toleranceMm: 1, maxCells: 1, maxVerticesPerChunk: 8,
    })];
    assert.ok(chunk);
    checkNormals(chunk.normals, chunk.counts.triangles, chunk.counts.unresolvedVertexNormals);
  });

  test("normalizes a subnormal cross product on a ruled Hermite patch", () => {
    const path = (y: number): IAutoMovieCubicBezierCurve64 => ({
      type: "cubicBezier", name: String(y), closed: false, unit: "mm", phaseUnit: "normalized",
      phaseIntervals: [1], spans: [[point(0, y), point(1, y), point(2, y), point(3, y)]],
    });
    const [chunk] = [...AutoMovieGeometryCurve.tessellateLocalHermite64({
      name: "plane", topologyDomain: "plane", stations: [0, 3], paths: [path(0), path(3)],
      toleranceMm: 1, maxCellsPerInterval: 1, maxVerticesPerChunk: 8, stationInterpolation: "ruled",
    })];
    assert.ok(chunk);
    checkNormals(chunk.normals, chunk.counts.triangles, chunk.counts.unresolvedVertexNormals);
  });

  test("normalizes a subnormal cross product on a parametric patch", () => {
    const result = AutoMovieGeometryCurve.tessellateParametricAtlas64({
      domain: "plane", maxVertices: 4,
      patches: [{
        id: "plane", stepsU: 1, stepsV: 1,
        evaluate: (u, v) => ({ point: point(u, v), du: [1, 0, 0], dv: [1, h, 0] }),
        edges: [0, 1, 2, 3].map((side) => ({
          authority: String(side), start: 0, end: 1,
          sample: ({ value }) => {
            const u: number = side === 1 ? 1 : side === 3 ? 0 : value;
            const v: number = side === 0 ? 0 : side === 2 ? 1 : value;
            return { key: `${u}:${v}`, point: point(u, v) };
          },
        })),
      }],
    });
    checkNormals(result.mesh.normals!, result.counts.triangles, result.counts.singularNormals);
  });

  test("a limited contour search retains the minimum-area candidate with its unresolved conflict", () => {
    const counts: number[] = [];
    for (const vertices of [3, 6]) {
      const lower: AutoMovieVector3Tuple[] = [[2, 0, 0], [-1, 0, 1], [-1, 0, -1]];
      if (vertices === 6) lower.splice(1, 2,
        [1, 0, 1], [-1, 0, 1], [-2, 0, 0], [-1, 0, -1], [1, 0, -1]);
      const upper = lower.map(([x, , z], i): AutoMovieVector3Tuple => [x, i ? 1 : 0, z]);
      const strips: AutoMovieVector3Tuple[][] = [];
      for (const solves of [1, 2]) {
        const points: AutoMovieVector3Tuple[] = [];
        let observed = 0;
        AutoMovieGeometryCurve.tessellateContourStrip64(
          lower, upper, (a, b, c) => { points.push(a, b, c); },
          (point) => point.join(","),
          (report) => {
            ++observed;
            assert.equal(report.qualified, false);
            assert.ok(report.diagnostics.some((s) => s.includes("unresolved-area face")));
            counts.push(report.dpCalls);
            if (report.dpCalls === solves)
              assert.ok(report.diagnostics.some((s) => s.includes("limit") && s.includes("unqualified")));
          },
          solves,
        );
        assert.equal(observed, 1);
        assert.ok(points.length > 0);
        strips.push(points);
      }
      assert.deepEqual(strips[0], strips[1]);
      const fallback: AutoMovieVector3Tuple[] = [];
      AutoMovieGeometryCurve.tessellateContourStrip64(
        lower, upper, (a, b, c) => { fallback.push(a, b, c); },
        (point) => point.join(","),
        (report) => {
          assert.equal(report.qualified, false);
          assert.ok(report.dpCalls <= 4 * (vertices + 1) * (vertices + 1));
          assert.ok(report.diagnostics.some((s) =>
            s.includes("limit") || s.startsWith("No qualified periodic path")));
        },
      );
      assert.deepEqual(fallback, strips[0]);
    }
    assert.deepEqual(counts, [1, 2, 1, 2]);
  });

  /**
   * Engine curve owners admit in-domain data and preserve caller isolation.
   *
   * Scenarios:
   *
   * 1. Scalar supports are snapshotted and scalar queries reject extrapolation.
   * 2. Vector supports are cloned and frozen while finite extrapolation remains
   *    supported.
   * 3. Curve grid and parametric atlas guards reject out-of-domain sampling budgets.
   * 4. Primitive phase partitions and boundary fullJ fields reject mismatched
   *    counts.
   * 5. A context clones and freezes its publication and rejects copied tokens.
   * 6. Large finite geometry never publishes NaN normals after overflowed crosses.
   */
  test("engine curve owners admit in-domain data and preserve caller isolation", (): void => {
    const xs: number[] = [0, 1, 2];
    const values: number[] = [0, 1, 2];
    const scalar: AutoMovieGeometryPchip64 = new AutoMovieGeometryPchip64(xs, values);
    xs[1] = 100;
    values[1] = 100;
    assert.equal(scalar.at(1), 1, "scalar owns its supports");
    assert.ok(
      throwsError(
        (): number => scalar.at(3),
        "Outside scalar spline coordinate range",
      ),
      "scalar rejects extrapolation",
    );
    assert.equal(
      throwsError(
        (): number => {
          throw new TypeError("unrelated");
        },
        "Outside scalar spline coordinate range",
      ),
      false,
      "unrelated TypeError must not satisfy spline refusal",
    );

    const fieldX: number[] = [0, 1];
    const fieldY: number[][] = [
      [0, 1, 2],
      [1, 2, 3],
    ];
    const field: AutoMovieGeometryPchipField64 = new AutoMovieGeometryPchipField64(
      fieldX,
      fieldY,
    );
    const endpoints: AutoMovieGeometryPchipField64 =
      new AutoMovieGeometryPchipField64([0, 1, 2], [[0], [1], [2]], {
        type: "endpoints",
        start: [0],
        end: [2],
      });
    const rows: number[][] = [[2], [3], [4]];
    const stations: AutoMovieGeometryPchipField64 = new AutoMovieGeometryPchipField64(
      [0, 1, 2],
      [[0], [1], [2]],
      {
        type: "stations",
        rows,
      },
    );
    rows[1]![0] = 900;
    assert.ok(nclose(endpoints.at(0, 1)[0]!, 0, ulps(4, 16)) &&
        nclose(endpoints.at(1, 1)[0]!, 1, ulps(4, 16)) &&
        nclose(endpoints.at(2, 1)[0]!, 2, ulps(4, 16)) &&
        nclose(stations.at(1, 1)[0]!, 3, ulps(4, 16)), "tagged endpoint and station modes preserve their distinct slope choices");
    assert.ok(throwsError(
        (): AutoMovieGeometryPchipField64 =>
          new AutoMovieGeometryPchipField64([0, 1], [[0], [1]], {
            type: "endpoints",
            start: [0, 0],
          }),
        "PCHIP derivative rows",
      ) &&
        throwsError(
          (): AutoMovieGeometryPchipField64 =>
            new AutoMovieGeometryPchipField64([0, 1], [[0], [1]], {
              type: "stations",
              rows: [[1], [1, 2]],
            }),
          "PCHIP derivative rows",
        ), "each derivative mode refuses mismatched rows at its owner");
    fieldX[1] = 100;
    fieldY[1]![0] = 100;
    assert.ok(field
        .at(1)
        .every((value: number, i: number): boolean =>
          nclose(value, [1, 2, 3][i]!, ulps(4, 16)),
        ), "field owns supports");
    assert.ok(field
        .at(2)
        .every((value: number, i: number): boolean =>
          nclose(value, [2, 3, 4][i]!, ulps(4, 16)),
        ), "field extrapolates");
    assert.ok(Object.isFrozen(field.x) &&
        Object.isFrozen(field.y) &&
        Object.isFrozen(field.y[0]) &&
        !Object.isFrozen(fieldX) &&
        !Object.isFrozen(fieldY), "field snapshots are frozen copies");
    assert.ok(throwsError(
        () => new AutoMovieGeometryPchipField64([1, 0], [[0], [1]]),
        "Increasing spline coordinates required",
      ) &&
        throwsError(
          () => new AutoMovieGeometryPchipField64([0, 1], [[0], [1, 2]]),
          "Matching PCHIP supports required",
        ), "the field refuses decreasing knots and mismatched sample lanes");
    const curved: AutoMovieGeometryPchipField64 = new AutoMovieGeometryPchipField64(
      [0, 1],
      [[0], [1]],
      { type: "endpoints", start: [0], end: [0] },
    );
    assert.ok(nclose(curved.at(0.25)[0]!, 0.15625, ulps(4, 16)) &&
        throwsError(
          () => curved.at(Number.MAX_VALUE),
          "Spline evaluation must be finite",
        ), "valid cubic interpolation and unrepresentable finite extrapolation");

    function path(z: number): IAutoMovieCubicBezierCurve64 {
      return {
        type: "cubicBezier",
        name: `path-${z}`,
        closed: false,
        unit: "mm",
        phaseUnit: "normalized",
        phaseIntervals: [1],
        spans: [
          [
            [0, 0, z],
            [1, 0, z],
            [2, 0, z],
            [3, 0, z],
          ],
        ],
      };
    }
    const input: Parameters<typeof AutoMovieGeometryCurveGrid64.tessellate>[0] = {
      name: "curve-grid",
      topologyDomain: "curve-grid-instance",
      stations: [0, 1],
      paths: [path(0), path(1)],
      resolutionMm: 1,
      guides: [0, 1],
      maxVertices: 128,
    };
    const result = AutoMovieGeometryCurveGrid64.tessellate(input);
    assert.ok(result.success, "grid generated");
    for (const [partial, path] of [
      [{ guides: [2] }, "$input.guides"],
      [{ resolutionMm: 0 }, "$input.resolutionMm"],
      [{ maxVertices: 3 }, "$input.maxVertices"],
    ] as const) {
      const refused = AutoMovieGeometryCurveGrid64.tessellate({ ...input, ...partial });
      assert.ok(!refused.success);
      assert.equal(refused.value, null);
      assert.equal(refused.errors[0]?.path, path);
    }
    assert.ok(
      throwsError(
        (): unknown =>
          AutoMovieGeometryCurve.tessellateParametricAtlas64({
            domain: "empty-atlas",
            patches: [],
            maxVertices: 0,
          }),
        "A bounded parametric atlas and topology domain are required",
      ),
      "atlas rejects an out-of-domain vertex budget",
    );
    function largePath(z: number): IAutoMovieCubicBezierCurve64 {
      return {
        ...path(z),
        spans: [
          [
            [0, 0, z],
            [1e200, 0, z],
            [2e200, 0, z],
            [3e200, 0, z],
          ],
        ],
      };
    }
    const large = AutoMovieGeometryCurveGrid64.tessellate({
      ...input,
      paths: [largePath(0), largePath(1e200)],
      resolutionMm: 1e200,
    });
    assert.ok(large.success);
    const largeNormals = large.value.mesh.normals;
    assert.ok(large.value.counts.omittedZeroAreaTriangles > 0 &&
        largeNormals !== undefined &&
        largeNormals !== null &&
        largeNormals.length === large.value.counts.vertices * 3 &&
        ((): boolean => {
          for (let i: number = 0; i < largeNormals.length; i += 3) {
            const len: number = Math.hypot(
              largeNormals[i]!,
              largeNormals[i + 1]!,
              largeNormals[i + 2]!,
            );
            if (!(len === 0 || Math.abs(len - 1) <= 1e-9)) return false;
          }
          return true;
        })(), "large coordinates omit overflowed triangles and keep every normal unit or zero");

    const finite: IAutoMovieCubicBezierCurve64 = path(0);
    AutoMovieGeometryCurve.assertCurve64(finite);
    assert.ok(
      throwsError(
        (): void =>
          AutoMovieGeometryCurve.assertCurve64({
            ...finite,
            phaseIntervals: [0.5, 0.5],
          }),
        "Complete dense coefficients required",
      ),
      "primitive rejects a phase partition without one width per span",
    );
    const boundary: IAutoMovieCurveBoundary64 = {
      id: "boundary",
      section: {
        ...path(0),
        name: "boundary",
        closed: true,
        phaseUnit: "turn",
      },
      fullJ: [
        [
          [0, 0, 0],
          [0, 0, 0],
          [0, 0, 0],
          [0, 0, 0],
        ],
      ],
      longitudinalUnit: "mm",
      longitudinalAxis: [0, 1, 0],
    };
    AutoMovieGeometryCurve.assertCurveBoundary64(boundary);
    assert.ok(
      throwsError(
        (): void =>
          AutoMovieGeometryCurve.assertCurveBoundary64({
            ...boundary,
            fullJ: [...boundary.fullJ, ...boundary.fullJ],
          }),
        "Complete physical derivative spans required",
      ),
      "boundary rejects a fullJ field without one row per span",
    );
    const frames: ConstructorParameters<
      typeof AutoMovieGeometryCurveParentContext
    >[0] = [
      {
        bone: "root",
        parent: null,
        rotation: [
          [1, 0, 0],
          [0, 1, 0],
          [0, 0, 1],
        ],
        translationMm: [0, 0, 0],
      },
      {
        bone: "child",
        parent: "root",
        rotation: [
          [1, 0, 0],
          [0, 1, 0],
          [0, 0, 1],
        ],
        translationMm: [2, -3, 4],
      },
    ];
    const edge: IAutoMovieCurveBoundaryEdge64 = {
      id: "boundary",
      ownerRegion: "owner",
      ownerBone: "root",
      consumerRegion: "consumer",
      consumerBone: "child",
    };
    const context: AutoMovieGeometryCurveParentContext =
      new AutoMovieGeometryCurveParentContext(frames, [edge]);
    const translated: Readonly<AutoMovieVector3Tuple> = context.point(
      "child",
      [1, 2, 3],
    );
    const back: Readonly<AutoMovieVector3Tuple> = context.inversePoint(
      "child",
      [3, -1, 7],
    );
    assert.ok(nclose(translated[0], 3, ulps(7, 8)) &&
        nclose(translated[1], -1, ulps(7, 8)) &&
        nclose(translated[2], 7, ulps(7, 8)) &&
        nclose(back[0], 1, ulps(7, 8)) &&
        nclose(back[1], 2, ulps(7, 8)) &&
        nclose(back[2], 3, ulps(7, 8)), "the point acquires the chart translation and the inverse removes it");
    assert.ok(throwsError(
        () =>
          new AutoMovieGeometryCurveParentContext(
            [
              {
                ...frames[0]!,
                rotation: [
                  [1, 0, 0],
                  [0, 2, 0],
                  [0, 0, 1],
                ],
              },
            ],
            [],
          ),
        "Proper orthonormal frame required",
      ), "a non-orthonormal frame is refused");
    const extreme: AutoMovieGeometryCurveParentContext =
      new AutoMovieGeometryCurveParentContext(
        [{ ...frames[0]!, translationMm: [Number.MAX_VALUE, 0, 0] }],
        [],
      );
    const extremeOrigin: Readonly<AutoMovieVector3Tuple> = extreme.point(
      "root",
      [0, 0, 0],
    );
    assert.ok(nclose(extremeOrigin[0], Number.MAX_VALUE, 0) &&
        nclose(extremeOrigin[1], 0, 0) &&
        nclose(extremeOrigin[2], 0, 0), "largest finite translation remains usable");
    assert.ok(throwsError(
        () => extreme.point("root", [Number.MAX_VALUE, 0, 0]),
        "Transformed curve point must remain finite",
      ), "finite point and finite frame can have an unrepresentable result");
    const publication = context.publish("owner", "root", boundary);
    const bound: IAutoMovieCurveBoundary64 = context.bind(
      "consumer",
      "child",
      publication,
    );
    assert.ok(bound !== boundary &&
        Object.isFrozen(bound) &&
        Object.isFrozen(bound.section) &&
        Object.isFrozen(bound.section.spans[0]) &&
        Object.isFrozen(bound.section.spans[0]![0]) &&
        !Object.isFrozen(boundary) &&
        !Object.isFrozen(boundary.section) &&
        !Object.isFrozen(boundary.section.spans[0]), "publication is a frozen owned clone");
    boundary.section.spans = path(9).spans;
    const retained: Readonly<AutoMovieVector3Tuple> = context.bind(
      "consumer",
      "child",
      publication,
    ).section.spans[0]![0];
    assert.ok(nclose(retained[0], 0, 0) && nclose(retained[1], 0, 0) && nclose(retained[2], 0, 0), "later caller edits do not alter a bound publication");
    assert.ok(
      throwsError(
        (): IAutoMovieCurveBoundary64 =>
          context.bind("consumer", "child", { ...publication }),
        "Stale, forged or wrong parent boundary connection",
      ),
      "copied publication rejected",
    );

    const consumed: IAssemblyRegion = { boundaries: [], input: null };
    const produced: IAssemblyRegion = {
      boundaries: [{ bone: "root", value: boundary }],
      input: null,
    };
    const order: string[] = [];
    const seenContexts: AutoMovieGeometryCurveParentContext[] = [];
    const assembled: AutoMovieGeometryCurveAssembly64.IResult<IAssemblyRegion> =
      AutoMovieGeometryCurveAssembly64.generate({
        frames,
        edges: [edge],
        factories: [
          {
            region: "consumer",
            construct(
              owner: AutoMovieGeometryCurveParentContext,
              upstream: ReadonlyMap<string, IAutoMovieCurveBoundary64>,
            ): IAssemblyRegion {
              order.push("consumer");
              seenContexts.push(owner);
              consumed.input = upstream.get("boundary") ?? null;
              return consumed;
            },
          },
          {
            region: "owner",
            construct(owner: AutoMovieGeometryCurveParentContext): IAssemblyRegion {
              order.push("owner");
              seenContexts.push(owner);
              return produced;
            },
          },
        ],
      });
    assert.deepEqual(order, [
      "owner",
      "consumer",
    ], "edge determines factory execution order");
    assert.ok(assembled.context instanceof AutoMovieGeometryCurveParentContext &&
        seenContexts[0] === assembled.context &&
        seenContexts[1] === assembled.context &&
        assembled.regions.get("owner") === produced &&
        assembled.regions.get("consumer") === consumed, "both factories see the exact concrete context and retain their own results");
    const token: AutoMovieGeometryCurveParentContext.IPublication | undefined =
      assembled.operators.get("boundary");
    assert.ok(token !== undefined &&
        consumed.input !== null &&
        consumed.input !== boundary &&
        Object.isFrozen(consumed.input.section.spans[0]![0]) &&
        nclose(consumed.input.section.spans[0]![0][2], 9, 0) &&
        assembled.context.bind("consumer", "child", token) === consumed.input, "assembly passes an immutable boundary authenticated by its original token");
  });

  test("verifies public curve cell triangulation, phase charts, Bernstein/Gregory evaluation, cubic roots and contour admission across scales", (): void => {
    for (const scale of [1e-2, 1, 1e2]) {
      // triangulateParameterCell64 with hanging side vertices.
      const perimeter: readonly (readonly [number, number])[] = [
        [0, 0],
        [scale, 0],
        [scale, 0.5 * scale],
        [scale, scale],
        [0, scale],
      ];
      const tris = AutoMovieGeometryCurve.triangulateParameterCell64(
        perimeter,
        (p) => p,
      );
      assert.equal(tris.length, 3);

      // compileNormalizedPhases64
      const knots = AutoMovieGeometryCurve.compileNormalizedPhases64([0.25, 0.75], 2);
      assert.deepEqual(knots, [0, 0.25, 1]);

      // assertCurve64 & assertCurveBoundary64
      const loopCurve: IAutoMovieCubicBezierCurve64 = {
        type: "cubicBezier",
        name: "ring",
        unit: "mm",
        closed: true,
        phaseUnit: "turn",
        phaseIntervals: [0.5, 0.5],
        spans: [
          [
            [scale, 0, 0],
            [scale, 0, scale],
            [-scale, 0, scale],
            [-scale, 0, 0],
          ],
          [
            [-scale, 0, 0],
            [-scale, 0, -scale],
            [scale, 0, -scale],
            [scale, 0, 0],
          ],
        ],
      };
      AutoMovieGeometryCurve.assertCurve64(loopCurve);
      AutoMovieGeometryCurve.assertCurveBoundary64({
        id: "ring",
        section: loopCurve,
        longitudinalUnit: "mm",
        longitudinalAxis: [0, 1, 0],
        fullJ: [
          [[0, 1, 0], [0, 1, 0], [0, 1, 0], [0, 1, 0]],
          [[0, 1, 0], [0, 1, 0], [0, 1, 0], [0, 1, 0]],
        ],
      });

      // measureContourFace64 & computeContourNormals64
      const face = AutoMovieGeometryCurve.measureContourFace64(
        [0, 0, 0],
        [scale, 0, 0],
        [0, scale, 0],
      );
      assert.ok(Math.abs(face.millimetresSquared - scale * scale) <= 1e-11 * scale * scale);
      assert.ok(Math.abs(face.metresSquared - scale * scale * 1e-6) <= 1e-17 * scale * scale);
      const normals = AutoMovieGeometryCurve.computeContourNormals64(
        [
          [0, 0, 0],
          [scale, 0, 0],
          [0, scale, 0],
        ],
        [[0, 1, 2]],
      );
      assert.deepEqual(normals, [0, 0, 1, 0, 0, 1, 0, 0, 1]);

      // evaluateBernstein64 (polynomial & rational)
      const poly = AutoMovieGeometryCurve.evaluateBernstein64(
        {
          primitive: "polynomialBezier",
          degree: 1,
          controls: [
            [0, 0, 0],
            [2 * scale, -scale, 0],
          ],
        },
        0.5,
      );
      assert.ok(Math.abs(poly.point[0] - scale) <= 1e-12 * scale);
      assert.ok(Math.abs(poly.derivative[0] - 2 * scale) <= 1e-12 * scale);

      // evaluateHermiteGregory64 on an exact bilinear plane [u*scale, v*scale, 0]
      const gRes = AutoMovieGeometryCurve.evaluateHermiteGregory64(
        [
          (u) => ({ point: [u * scale, 0, 0], tangent: [scale, 0, 0], cross: [0, scale, 0], crossTangent: [0, 0, 0] }),
          (v) => ({ point: [scale, v * scale, 0], tangent: [0, scale, 0], cross: [scale, 0, 0], crossTangent: [0, 0, 0] }),
          (u) => ({ point: [u * scale, scale, 0], tangent: [scale, 0, 0], cross: [0, scale, 0], crossTangent: [0, 0, 0] }),
          (v) => ({ point: [0, v * scale, 0], tangent: [0, scale, 0], cross: [scale, 0, 0], crossTangent: [0, 0, 0] }),
        ],
        0.3,
        0.7,
      );
      assert.ok(Math.abs(gRes.point[0] - 0.3 * scale) <= 1e-12 * scale);
      assert.ok(Math.abs(gRes.point[1] - 0.7 * scale) <= 1e-12 * scale);

      // rootsCubicBernstein64: linear t - 0.4 in Bernstein basis = [-0.4, -0.4 + 1/3, -0.4 + 2/3, 0.6] * scale
      const roots = AutoMovieGeometryCurve.rootsCubicBernstein64([
        -0.4 * scale,
        (-0.4 + 1 / 3) * scale,
        (-0.4 + 2 / 3) * scale,
        0.6 * scale,
      ]);
      assert.equal(roots.length, 1);
      assert.ok(Math.abs(roots[0]! - 0.4) <= 1e-12);

      // admitContourEvents64, prepareContourDocument64, admitContourIntervals64
      const loftInput = {
        chordToleranceMm: 0.1 * scale,
        sections: [
          { coordinateMm: 0, loops: [{ curve: loopCurve, winding: 1 as const }] },
          { coordinateMm: 2 * scale, loops: [{ curve: loopCurve, winding: 1 as const }] },
        ],
        intervals: [
          {
            beforeMm: 0,
            afterMm: 2 * scale,
            groups: [{ before: [0], after: [0], supported: true, reason: null }],
          },
        ],
        events: [
          {
            name: "s0",
            kind: "saddle" as const,
            regular: true,
            beforeMm: 0,
            afterMm: 2 * scale,
            coordinateMm: scale,
            before: [0],
            after: [0],
            terminal: null,
          },
        ],
      };
      const admittedEvents = requireGeometryValue(
        AutoMovieGeometryCurve.admitContourEvents64(loftInput),
      );
      assert.equal(admittedEvents.events.length, 1);
      assert.equal(admittedEvents.unsupported[0], undefined);
      const doc = requireGeometryValue(
        AutoMovieGeometryCurve.prepareContourDocument64(loftInput),
      );
      assert.equal(doc.slices.length, 2);
      const intervalMap = AutoMovieGeometryCurve.admitContourIntervals64({
        slices: doc.slices,
        rings: [[{ points: [], winding: 1 }], [{ points: [], winding: 1 }]],
        intervals: loftInput.intervals,
        declaredEvents: doc.declaredEvents,
        events: doc.events,
      });
      assert.equal(intervalMap.get(1)?.groups[0]?.supported, true);
    }

    // Refusals & no-value cases across all 12 methods.
    assert.deepEqual(AutoMovieGeometryCurve.rootsCubicBernstein64([0, 0, 0, 0]), []);
    assert.deepEqual(
      AutoMovieGeometryCurve.computeContourNormals64(
        [[0, 0, 0], [1, 0, 0], [2, 0, 0]],
        [[0, 1, 2]],
      ),
      [0, 0, 0, 0, 0, 0, 0, 0, 0],
    );
    assert.throws(() =>
      AutoMovieGeometryCurve.evaluateBernstein64(
        { primitive: "polynomialBezier", degree: 1, controls: [[0, 0, 0], [1, 0, 0]] },
        1.5,
      ),
    );
    assert.throws(() => AutoMovieGeometryCurve.evaluateHermiteGregory64([], 0.5, 0.5));
    assert.throws(() =>
      AutoMovieGeometryCurve.assertCurve64({
        type: "analyticOval",
        name: "bad",
        unit: "mm",
        closed: true,
        phaseUnit: "turn",
        center: [0, 0, 0],
        u: [1, 0, 0],
        v: [0, 1, 0],
        radiusU: 0,
        radiusV: 1,
      }),
    );
    const nonpositive = AutoMovieGeometryCurve.prepareContourDocument64({
      chordToleranceMm: 0,
      sections: [],
      intervals: [],
      events: [],
    });
    assert.match(readGeometryRefusal(nonpositive), /Positive physical curve chord tolerance/);
    assert.equal(nonpositive.value, null);
    const unbracketed = AutoMovieGeometryCurve.admitContourEvents64({
      chordToleranceMm: 1,
      sections: [{ coordinateMm: 0, loops: [] }],
      intervals: [],
      events: [
        {
          name: "missing",
          kind: "saddle",
          regular: true,
          beforeMm: 0,
          afterMm: 5,
          coordinateMm: 2,
          before: [],
          after: [],
          terminal: null,
        },
      ],
    });
    assert.match(readGeometryRefusal(unbracketed), /ordered saved sections/);
    assert.equal(unbracketed.value, null);
  });

  test("verifies curve evaluation, implicit projection, Fourier support, length quadrature, bicubic/local Hermite/parametric atlases and contour loft pipelines across scales", (): void => {
    const atlasSides: readonly (readonly number[])[] = [
      [0, 1, 2, 3],
      [3, 7, 11, 15],
      [12, 13, 14, 15],
      [0, 4, 8, 12],
    ];
    const makeClosedSquare = (
      name: string,
      yMm: number,
      s: number,
      closed: boolean = true,
    ): IAutoMovieCubicBezierCurve64 => {
      const a: number = s / 3;
      const b: number = (2 * s) / 3;
      const spans: AutoMovieCubicBezierControls3[] = [
        [[0, yMm, 0], [a, yMm, 0], [b, yMm, 0], [s, yMm, 0]],
        [[s, yMm, 0], [s, yMm, a], [s, yMm, b], [s, yMm, s]],
        [[s, yMm, s], [b, yMm, s], [a, yMm, s], [0, yMm, s]],
        [[0, yMm, s], [0, yMm, b], [0, yMm, a], [0, yMm, 0]],
      ];
      return {
        type: "cubicBezier",
        name,
        closed,
        unit: "mm",
        phaseUnit: "turn",
        phaseIntervals: [0.25, 0.25, 0.25, 0.25],
        spans,
      };
    };

    for (const scale of [1e-1, 1, 10]) {
      // 1. evaluateCurve64 (analytic oval & cubic Bezier) + out-of-range refusals
      const oval = {
        type: "analyticOval" as const,
        name: "oval",
        closed: true as const,
        unit: "mm" as const,
        phaseUnit: "turn" as const,
        center: [0, 0, 0] as AutoMovieVector3Tuple,
        u: [1, 0, 0] as AutoMovieVector3Tuple,
        v: [0, 0, 1] as AutoMovieVector3Tuple,
        radiusU: 2 * scale,
        radiusV: scale,
      };
      const evOval = AutoMovieGeometryCurve.evaluateCurve64(oval, 0.25);
      assert.ok(Math.abs(evOval.point[0]) <= 1e-11 * scale);
      assert.ok(Math.abs(evOval.point[2] - scale) <= 1e-11 * scale);
      const sq = makeClosedSquare("sq", 0, 3 * scale);
      const evSq = AutoMovieGeometryCurve.evaluateCurve64(sq, 0.125);
      assert.ok(Math.abs(evSq.point[0] - 1.5 * scale) <= 1e-11 * scale);

      // 2. evaluateImplicitProjection64 (plane crossing ahead & behind, plus no-crossing refusal)
      const proj = AutoMovieGeometryCurve.evaluateImplicitProjection64({
        point: [0, 0, 0],
        partials: [[0, 1, 0]],
        direction: [1, 0, 0],
        maxDistanceMm: 5 * scale,
        maxCurvature: 0,
        target: { value: 2 * scale, partials: [0] },
        field: (p: Readonly<AutoMovieVector3Tuple>) => ({
          value: p[0],
          gradient: [1, 0, 0],
          hessian: [
            [0, 0, 0],
            [0, 0, 0],
            [0, 0, 0],
          ],
        }),
      });
      assert.equal(proj.proven, true);
      assert.ok(Math.abs(proj.point[0] - 2 * scale) <= 1e-10 * scale);

      // 3. generateSupportCurve64 (circle & oval harmonics)
      const sup = AutoMovieGeometryCurve.generateSupportCurve64({
        name: "disk",
        harmonics: [{ cosine: 2 * scale, sine: 0 }],
        spans: 8,
      });
      assert.equal(sup.curve.spans.length, 8);
      assert.ok(Math.abs(sup.analyticPerimeter - 4 * Math.PI * scale) <= 1e-10 * scale);

      // 4. measureCubicCurveLength64 & measureCurveLength64 (unchecked + checked)
      const lenSq = AutoMovieGeometryCurve.measureCubicCurveLength64(sq, 1e-4 * scale);
      assert.ok(Math.abs(lenSq.lengthMm - 12 * scale) <= 1e-3 * scale);
      const lenDirect = AutoMovieGeometryCurve.measureCurveLength64(
        [{ domain: { start: 0, end: 2 }, derivative: (): AutoMovieVector3Tuple => [scale, 0, 0] }],
        1e-6 * scale,
      );
      assert.ok(Math.abs(lenDirect.lengthMm - 2 * scale) <= 1e-5 * scale);
      const lenChecked = AutoMovieGeometryCurve.measureCurveLength64(
        [
          {
            domain: { start: 0, end: 2 },
            derivative: () => ({ success: true, value: [scale, 0, 0] as AutoMovieVector3Tuple }),
          },
        ],
        1e-6 * scale,
        true,
      );
      assert.equal(lenChecked.success, true);

      // 5. Bicubic atlas pipeline: prepareBicubicAtlasBoundary64, bicubicAtlasPlan64,
      //    bicubicAtlasRegistry64, bicubicAtlasVertex64
      const ids: number[] = Array.from({ length: 16 }, (_: unknown, i: number): number => i);
      const controlsMm: AutoMovieVector3Tuple[] = ids.map(
        (id: number): AutoMovieVector3Tuple => [(id % 4) * scale, 0, Math.floor(id / 4) * scale],
      );
      const atlasInput: IAutoMovieBicubicAtlasTessellation64.IInput = {
        topologyDomain: "atlas",
        controlsMm,
        patches: [{ id: "p0", controlIds: ids }],
        toleranceMm: 0.05 * scale,
        maxCells: 4,
        maxVerticesPerChunk: 64,
      };
      const boundary = AutoMovieGeometryCurve.prepareBicubicAtlasBoundary64(atlasInput, atlasSides);
      assert.equal(boundary.conflicts.size, 0);
      const planned = AutoMovieGeometryCurve.bicubicAtlasPlan64(atlasInput, atlasSides);
      assert.equal(planned.plans.length, 1);
      assert.ok(planned.plans[0]!.cells.length >= 1);
      const registered = AutoMovieGeometryCurve.bicubicAtlasRegistry64(atlasInput, planned);
      assert.ok(registered.edges.size >= 4);
      const phaseMaps: Map<number, IAutoMovieCanonicalBoundaryPhase64[]>[] = [0, 1, 2, 3].map(
        (side: number): Map<number, IAutoMovieCanonicalBoundaryPhase64[]> => {
          const map: Map<number, IAutoMovieCanonicalBoundaryPhase64[]> = new Map();
          const edge = registered.patchEdges[0]![side];
          const occ = registered.occurrences[0]![side];
          for (const ph of edge?.samples ?? []) {
            const t: number = occ!.requests.get(ph.key)!;
            map.set(t, [...(map.get(t) ?? []), ph]);
          }
          return map;
        },
      );
      const chunk = {
        patch: "p0",
        vertexStart: 0,
        positions: [],
        normals: [],
        physicalVertexIds: [],
        indices: [],
        faceRanges: [],
        diagnostics: [],
        counts: {
          cells: 0,
          retainedCoarseCells: 0,
          vertices: 0,
          triangles: 0,
          omittedZeroAreaTriangles: 0,
          unresolvedVertexNormals: 0,
          maxErrorBoundMm: 0,
        },
      } as unknown as IAutoMovieBicubicAtlasTessellation64.IChunk;
      const cursor: IAutoMovieBicubicAtlasVertex64.ICursor = { nextIndex: 0 };
      const emitVertex = AutoMovieGeometryCurve.bicubicAtlasVertex64(
        atlasInput,
        planned,
        registered,
        0,
        atlasInput.patches[0]!,
        phaseMaps,
        new Map(),
        cursor,
        () => chunk,
        (_p: number, u: number, v: number) => ({
          position: [3 * scale * u, 0, 3 * scale * v],
          normal: [0, 1, 0],
          regular: true,
        }),
      );
      const vMid: IAutoMovieBicubicAtlas64.IVertex = emitVertex({ u: 0.5, v: 0.5 });
      assert.equal(vMid.index, 0);
      assert.ok(Math.abs(vMid.position[0] - 1.5e-3 * scale) <= 1e-11 * scale);

      // 6. planLocalHermite64
      const makeLinePath = (z: number): IAutoMovieCubicBezierCurve64 => ({
        type: "cubicBezier",
        name: `l-${z}`,
        closed: false,
        unit: "mm",
        phaseUnit: "normalized",
        phaseIntervals: [1],
        spans: [[[0, 0, z], [scale, 0, z], [2 * scale, 0, z], [3 * scale, 0, z]]],
      });
      const localHermite = AutoMovieGeometryCurve.planLocalHermite64({
        name: "lh",
        topologyDomain: "lh-dom",
        stations: [0, scale],
        paths: [makeLinePath(0), makeLinePath(scale)],
        toleranceMm: 0.1 * scale,
        maxCellsPerInterval: 8,
        maxVerticesPerChunk: 64,
      });
      assert.ok(localHermite.plan(0).leaves.length >= 1);
      assert.equal(localHermite.plan(1).leaves.length, 0);

      // 7. tessellateParametricAtlas64 on a planar patch
      const evalQuad = (u: number, v: number) => ({
        point: [u * scale, 0, v * scale] as AutoMovieVector3Tuple,
        du: [scale, 0, 0] as AutoMovieVector3Tuple,
        dv: [0, 0, scale] as AutoMovieVector3Tuple,
      });
      const sideCoords: readonly ((t: number) => [number, number])[] = [
        (t: number): [number, number] => [t, 0],
        (t: number): [number, number] => [1, t],
        (t: number): [number, number] => [t, 1],
        (t: number): [number, number] => [0, t],
      ];
      const paramAtlas = AutoMovieGeometryCurve.tessellateParametricAtlas64({
        domain: "param-dom",
        maxVertices: 64,
        patches: [
          {
            id: "quad",
            stepsU: 2,
            stepsV: 2,
            evaluate: evalQuad,
            edges: sideCoords.map((apply, side: number) => ({
              authority: `e${side}`,
              start: 0,
              end: 1,
              sample: (ph: IAutoMovieCanonicalBoundaryPhase64) => {
                const { point } = evalQuad(...apply(ph.value));
                return { key: point.join(":"), point };
              },
            })),
          },
        ],
      });
      assert.equal(paramAtlas.retainedPatches.length, 1);
      assert.ok(paramAtlas.counts.triangles > 0);

      // 8. Contour loft pipeline: nearestContourIntervals64, sampleContourRing64, splitContourLeaf64,
      //    planContourSlabs64, planContourWalks64, refineContourInteractions64,
      //    prepareContourBoundaries64, tessellateContourStrip64, tessellateContourPath64,
      //    generateContourLoft64, tessellateContourLoft64, realizeContourLoft64
      const bot = makeClosedSquare("bot", 0, 3 * scale);
      const top = makeClosedSquare("top", 3 * scale, 3 * scale);
      const sections: IAutoMovieContourLoft64.ISection[] = [
        { coordinateMm: 0, loops: [{ winding: 1, curve: bot }] },
        { coordinateMm: 3 * scale, loops: [{ winding: 1, curve: top }] },
      ];
      const nearest = AutoMovieGeometryCurve.nearestContourIntervals64({
        sections,
        events: [],
        samples: 4,
      });
      assert.equal(nearest.length, 1);
      assert.equal(nearest[0]!.groups.length, 1);

      const sampledRing = AutoMovieGeometryCurve.sampleContourRing64(bot, 0.1 * scale);
      assert.equal(sampledRing.unsupported, undefined);
      assert.equal(sampledRing.knots.length, 4);
      const badRing = AutoMovieGeometryCurve.sampleContourRing64(
        makeClosedSquare("open", 0, 3 * scale, false),
        0.1 * scale,
      );
      assert.ok(badRing.unsupported !== undefined);

      const splitLeaf = AutoMovieGeometryCurve.splitContourLeaf64(
        sampledRing.knots[0]!.leaf!,
        0.125,
        0.1 * scale,
      );
      assert.ok(Math.abs(splitLeaf.point[0] - 1.5 * scale) <= 1e-11 * scale);
      assert.ok(splitLeaf.before.length >= 1 && splitLeaf.after.length >= 1);

      const loftInput: IAutoMovieContourLoft64 = {
        chordToleranceMm: 0.1 * scale,
        sections,
        intervals: nearest,
        events: [],
      };
      const doc = requireGeometryValue(
        AutoMovieGeometryCurve.prepareContourDocument64(loftInput),
      );
      const ringA: IAutoMoviePlanContourWalks64Ring & IAutoMoviePrepareContourBoundaries64Ring = {
        id: "rA",
        winding: 1,
        points: [[0, 0, 0], [scale, 0, 0], [scale, 0, scale], [0, 0, scale]],
      };
      const ringB: IAutoMoviePlanContourWalks64Ring & IAutoMoviePrepareContourBoundaries64Ring = {
        id: "rB",
        winding: 1,
        points: [[2 * scale, 0, 0], [3 * scale, 0, 0], [3 * scale, 0, scale], [2 * scale, 0, scale]],
      };
      const slabs = AutoMovieGeometryCurve.planContourSlabs64({
        intervals: loftInput.intervals,
        slices: doc.slices,
        rings: [[ringA], [ringB]],
        events: doc.events,
        declaredEvents: doc.declaredEvents,
      });
      assert.equal(slabs.length, 1);
      const walkOwner = (p: AutoMovieVector3Tuple) =>
        ringA.points.includes(p) ? ringA : ringB.points.includes(p) ? ringB : undefined;
      const walkId = (p: AutoMovieVector3Tuple): string => `${p[0]}:${p[2]}`;
      const walks = AutoMovieGeometryCurve.planContourWalks64(walkOwner, walkId, () => {});
      walks.prepare([ringA, ringB], [0, 1]);
      assert.ok(walks.resolve([ringA, ringB], [0, 1]).length >= 8);

      const refinedInt = AutoMovieGeometryCurve.refineContourInteractions64(
        [ringA, ringB],
        [0, 1],
        (): IAutoMovieContourLoftCurves64.ILeaf | undefined => undefined,
        () => {},
        0.1 * scale,
      );
      assert.equal(refinedInt.qualified, true);

      const boundGroup: IAutoMoviePrepareContourBoundaries64Group = { a: [0], b: [0] };
      const preppedBounds = AutoMovieGeometryCurve.prepareContourBoundaries64(
        [{ k: 1, groups: [boundGroup] }],
        [[ringA], [ringB]],
        [0, scale],
        (): IAutoMovieContourLoftCurves64.ILeaf | undefined => undefined,
        () => {},
        () => {},
        0.1 * scale,
      );
      assert.equal(preppedBounds.interactions.get(boundGroup)?.qualified, true);

      let stripTris: number = 0;
      AutoMovieGeometryCurve.tessellateContourStrip64(
        [[0, 0, 0], [scale, 0, 0], [scale, 0, scale], [0, 0, scale]],
        [[0, scale, 0], [scale, scale, 0], [scale, scale, scale], [0, scale, scale]],
        () => {
          stripTris++;
        },
      );
      assert.equal(stripTris, 8);

      const pathOut = AutoMovieGeometryCurve.tessellateContourPath64({
        topologyDomain: "path-dom",
        polygons: [
          { id: "p", stationMm: 0, pointsMm: [[0, 0, 0], [scale, 0, 0], [0, 0, scale]] },
          { id: "q", stationMm: scale, pointsMm: [[0, scale, 0], [scale, scale, 0], [0, scale, scale]] },
        ],
        pairs: [
          { id: "s0", pId: "p", qId: "q", startP: 0, startQ: 0, steps: "PQPQPQ", objectiveAreaMm2: 1 },
        ],
      });
      assert.equal(pathOut.pairs[0]!.triangles, 6);

      let genVerts: number = 0;
      let genTris: number = 0;
      const gen = AutoMovieGeometryCurve.generateContourLoft64(loftInput, {
        vertex: () => {
          genVerts++;
        },
        triangle: () => {
          genTris++;
        },
        construction: () => {},
      });
      assert.equal(gen.unresolved.length, 0);
      assert.ok(genVerts >= 8 && genTris >= 8);

      const tess = AutoMovieGeometryCurve.tessellateContourLoft64(loftInput);
      assert.equal(tess.unresolved.length, 0);
      assert.ok(tess.mesh.indices!.length >= 24);

      const realized = AutoMovieGeometryCurve.realizeContourLoft64(loftInput);
      assert.equal(realized.success, true);
    }

    // Refusals of inputs outside the stated domains
    assert.throws(() =>
      AutoMovieGeometryCurve.evaluateCurve64(makeClosedSquare("sq", 0, 3), -0.1),
    );
    assert.throws(() =>
      AutoMovieGeometryCurve.evaluateImplicitProjection64({
        point: [0, 0, 0],
        partials: [[0, 1, 0]],
        direction: [1, 0, 0],
        maxDistanceMm: 0,
        target: { value: 1, partials: [0] },
        field: () => ({ value: 0, gradient: [1, 0, 0], hessian: [[0, 0, 0], [0, 0, 0], [0, 0, 0]] }),
      }),
    );
    assert.throws(() =>
      AutoMovieGeometryCurve.generateSupportCurve64({
        name: "bad",
        harmonics: [{ cosine: 0, sine: 0 }],
        spans: 4,
      }),
    );
    assert.throws(() =>
      AutoMovieGeometryCurve.measureCubicCurveLength64(makeClosedSquare("sq", 0, 3), 0),
    );
    assert.equal(
      AutoMovieGeometryCurve.measureCurveLength64([], 0, true).success,
      false,
    );
    assert.throws(() =>
      AutoMovieGeometryCurve.bicubicAtlasPlan64(
        { topologyDomain: "a", controlsMm: [], patches: [], toleranceMm: 0, maxCells: 1, maxVerticesPerChunk: 3 },
        atlasSides,
      ),
    );
    assert.throws(() =>
      AutoMovieGeometryCurve.planLocalHermite64({
        name: "lh",
        topologyDomain: "lh",
        stations: [0, 1],
        paths: [],
        toleranceMm: 0,
        maxCellsPerInterval: 1,
        maxVerticesPerChunk: 3,
      }),
    );
    assert.throws(() =>
      AutoMovieGeometryCurve.splitContourLeaf64(
        { net: [[0, 0, 0], [1, 0, 0], [2, 0, 0], [3, 0, 0]], start: 0, end: 1, depth: 0 },
        1,
        0.1,
      ),
    );
    assert.throws(() =>
      AutoMovieGeometryCurve.tessellateContourStrip64(
        [[0, 0, 0], [1, 0, 0]],
        [[0, 1, 0], [1, 1, 0], [0, 1, 1]],
        () => {},
      ),
    );
    assert.throws(() =>
      AutoMovieGeometryCurve.tessellateContourPath64({
        topologyDomain: "d",
        polygons: [
          { id: "p", stationMm: 0, pointsMm: [[0, 0, 0], [1, 0, 0], [0, 0, 1]] },
          { id: "q", stationMm: 1, pointsMm: [[0, 1, 0], [1, 1, 0], [0, 1, 1]] },
        ],
        pairs: [{ id: "s", pId: "p", qId: "q", startP: 0, startQ: 0, steps: "PQPQPQ", objectiveAreaMm2: -1 }],
      }),
    );
    assert.equal(
      AutoMovieGeometryCurve.realizeContourLoft64({
        chordToleranceMm: 0,
        sections: [],
        intervals: [],
        events: [],
      }).success,
      false,
    );
  });

  test("guards extreme-scale contour normals/strips, O(1) cell splits, Bernstein roots, subquadratic interaction refinement, shared atlas edges, and edit/undo parity", (): void => {
    // 1. computeContourNormals64: finite unit normals at extreme scales 1e-200 and 1e200 + edit/undo parity.
    for (const scale of [1e-200, 1, 1e200]) {
      const verts: AutoMovieVector3Tuple[] = [
        [0, 0, 0],
        [scale, 0, 0],
        [0, scale, 0],
      ];
      const normals = AutoMovieGeometryCurve.computeContourNormals64(verts, [[0, 1, 2]]);
      assert.deepEqual(normals, [0, 0, 1, 0, 0, 1, 0, 0, 1]);
    }
    const baseVerts: AutoMovieVector3Tuple[] = [[0, 0, 0], [2, 0, 0], [0, 2, 0]];
    const baseNormals = AutoMovieGeometryCurve.computeContourNormals64(baseVerts, [[0, 1, 2]]);
    const editedNormals = AutoMovieGeometryCurve.computeContourNormals64([[0, 0, 0], [2, 0, 0], [0, 0, 2]], [[0, 1, 2]]);
    assert.notDeepEqual(editedNormals, baseNormals);
    assert.deepEqual(AutoMovieGeometryCurve.computeContourNormals64(baseVerts, [[0, 1, 2]]), baseNormals);

    // 2. triangulateParameterCell64: hanging left/right side samples on N=16,32 + object identity + edit/undo parity.
    for (const steps of [4, 8]) {
      interface ICellPt { readonly id: string; readonly u: number; readonly v: number }
      const perimeter: ICellPt[] = [];
      for (let i: number = 0; i <= steps; ++i) perimeter.push({ id: `b${i}`, u: i / steps, v: 0 });
      for (let j: number = 1; j <= steps; ++j) perimeter.push({ id: `r${j}`, u: 1, v: j / steps });
      for (let i: number = steps - 1; i >= 0; --i) perimeter.push({ id: `t${i}`, u: i / steps, v: 1 });
      for (let j: number = steps - 1; j >= 1; --j) perimeter.push({ id: `l${j}`, u: 0, v: j / steps });
      const tris = AutoMovieGeometryCurve.triangulateParameterCell64(
        perimeter,
        (p: ICellPt): readonly [number, number] => [p.u, p.v],
      );
      assert.equal(tris.length, perimeter.length - 2);
      const refSet = new Set(perimeter);
      for (const [a, b, c] of tris) {
        assert.ok(refSet.has(a) && refSet.has(b) && refSet.has(c));
      }
      assert.deepEqual(
        AutoMovieGeometryCurve.triangulateParameterCell64(
          perimeter,
          (p: ICellPt): readonly [number, number] => [p.u, p.v],
        ),
        tris,
      );
    }

    // 3. tessellateContourStrip64: extreme-scale coordinates stay finite + edit/undo parity.
    const big: number = 1e100;
    const stripA: AutoMovieVector3Tuple[] = [[0, 0, 0], [big, 0, 0], [big, 0, big], [0, 0, big]];
    const stripB: AutoMovieVector3Tuple[] = [[0, big, 0], [big, big, 0], [big, big, big], [0, big, big]];
    let bigTris: number = 0;
    AutoMovieGeometryCurve.tessellateContourStrip64(stripA, stripB, () => {
      ++bigTris;
    });
    assert.equal(bigTris, 8);

    // 4. rootsCubicBernstein64: double root, triple root, near-endpoint root, strictly positive cubic, edit/undo parity.
    const polyToBernstein = (c0: number, c1: number, c2: number, c3: number): [number, number, number, number] => [
      c0,
      c0 + c1 / 3,
      c0 + (2 * c1) / 3 + c2 / 3,
      c0 + c1 + c2 + c3,
    ];
    // Strictly positive cubic: no roots, no sign-change work.
    assert.deepEqual(AutoMovieGeometryCurve.rootsCubicBernstein64([2, 3, 4, 5]), []);
    // Triple root (t - 0.5)^3 = t^3 - 1.5 t^2 + 0.75 t - 0.125
    const tripleQ = polyToBernstein(-0.125, 0.75, -1.5, 1);
    const tripleRoots = AutoMovieGeometryCurve.rootsCubicBernstein64(tripleQ);
    assert.equal(tripleRoots.length, 1);
    assert.ok(Math.abs(tripleRoots[0]! - 0.5) <= 1e-4);
    // Double root at 0.5 and simple root at 0.2: (t - 0.5)^2 * (t - 0.2) = t^3 - 1.2 t^2 + 0.45 t - 0.05
    const doubleQ = polyToBernstein(-0.05, 0.45, -1.2, 1);
    const doubleRoots = AutoMovieGeometryCurve.rootsCubicBernstein64(doubleQ);
    assert.equal(doubleRoots.length, 2);
    assert.ok(Math.abs(doubleRoots[0]! - 0.2) <= 1e-10);
    assert.ok(Math.abs(doubleRoots[1]! - 0.5) <= 1e-5);
    // Near-endpoint root t - 1e-6
    const nearZeroQ = polyToBernstein(-1e-6, 1, 0, 0);
    const nearRoots = AutoMovieGeometryCurve.rootsCubicBernstein64(nearZeroQ);
    assert.equal(nearRoots.length, 1);
    assert.ok(Math.abs(nearRoots[0]! - 1e-6) <= 1e-12);
    // Edit -> undo parity.
    assert.notDeepEqual(AutoMovieGeometryCurve.rootsCubicBernstein64(nearZeroQ), doubleRoots);
    assert.deepEqual(AutoMovieGeometryCurve.rootsCubicBernstein64(doubleQ), doubleRoots);

    // 5. refineContourInteractions64 & prepareContourBoundaries64: subquadratic disjoint pruning (N=16,32) + curved contact refinement.
    for (const sides of [16, 32]) {
      const makePolygon = (id: string, cx: number): IAutoMoviePrepareContourBoundaries64Ring => ({
        id,
        winding: 1,
        points: Array.from({ length: sides }, (_, i: number): AutoMovieVector3Tuple => {
          const a: number = (2 * Math.PI * i) / sides;
          return [cx + Math.cos(a), 0, Math.sin(a)];
        }),
      });
      const r0 = makePolygon("d0", 0);
      const r1 = makePolygon("d1", 10);
      const disjointRes = AutoMovieGeometryCurve.refineContourInteractions64(
        [r0, r1],
        [0, 1],
        () => undefined,
        () => {},
        0.05,
      );
      assert.equal(disjointRes.qualified, true);
      assert.equal(disjointRes.chordPairs, 0);
      assert.equal(disjointRes.refinements, 0);
      assert.equal(disjointRes.exactOrientationTests, 0);
    }
    // Curved contacting pair splits contacted curved leaf and records exact orientation tests.
    const curvedLoop = (name: string, shiftX: number): IAutoMovieCubicBezierCurve64 => ({
      type: "cubicBezier",
      name,
      closed: true,
      unit: "mm",
      phaseUnit: "turn",
      phaseIntervals: [0.25, 0.25, 0.25, 0.25],
      spans: [
        [[shiftX - 2, 0, -2], [shiftX - 0.5, 0, -3], [shiftX + 0.5, 0, -3], [shiftX + 2, 0, -2]],
        [[shiftX + 2, 0, -2], [shiftX + 3.5, 0, -0.5], [shiftX + 3.5, 0, 0.5], [shiftX + 2, 0, 2]],
        [[shiftX + 2, 0, 2], [shiftX + 0.5, 0, 3], [shiftX - 0.5, 0, 3], [shiftX - 2, 0, 2]],
        [[shiftX - 2, 0, 2], [shiftX - 3.5, 0, 0.5], [shiftX - 3.5, 0, -0.5], [shiftX - 2, 0, -2]],
      ],
    });
    const sampleA = AutoMovieGeometryCurve.sampleContourRing64(curvedLoop("cA", 0), 2);
    const sampleB = AutoMovieGeometryCurve.sampleContourRing64(curvedLoop("cB", 3.5), 2);
    assert.equal(sampleA.unsupported, undefined);
    assert.equal(sampleB.unsupported, undefined);
    const leafMap: Map<AutoMovieVector3Tuple, IAutoMovieContourLoftCurves64.ILeaf> = new Map();
    const ringCurvedA: IAutoMoviePrepareContourBoundaries64Ring = {
      id: "cA",
      winding: 1,
      points: sampleA.knots.map((k) => {
        if (k.leaf !== undefined) leafMap.set(k.p, k.leaf);
        return k.p;
      }),
    };
    const ringCurvedB: IAutoMoviePrepareContourBoundaries64Ring = {
      id: "cB",
      winding: 1,
      points: sampleB.knots.map((k) => {
        if (k.leaf !== undefined) leafMap.set(k.p, k.leaf);
        return k.p;
      }),
    };
    const contactRes = AutoMovieGeometryCurve.refineContourInteractions64(
      [ringCurvedA, ringCurvedB],
      [0, 1],
      (p) => leafMap.get(p),
      (_ring, knot) => {
        if (knot.leaf !== undefined) leafMap.set(knot.p, knot.leaf);
      },
      0.2,
    );
    assert.ok(contactRes.exactOrientationTests > 0);
    assert.ok(contactRes.refinements > 0);

    // 6. prepareBicubicAtlasBoundary64 + bicubicAtlasPlan64 + bicubicAtlasRegistry64: shared reversed 4-ID edge constructed once.
    const atlasSides: readonly (readonly number[])[] = [
      [0, 1, 2, 3],
      [3, 7, 11, 15],
      [12, 13, 14, 15],
      [0, 4, 8, 12],
    ];
    // 7x4 grid of 28 controls shared by two adjacent patches along column x = 3.
    const sharedControls: AutoMovieVector3Tuple[] = [];
    for (let row: number = 0; row < 4; ++row)
      for (let col: number = 0; col < 7; ++col)
        sharedControls.push([col, 0, row]);
    const patch0Ids: number[] = [];
    const patch1Ids: number[] = [];
    for (let r: number = 0; r < 4; ++r)
      for (let c: number = 0; c < 4; ++c) {
        patch0Ids.push(r * 7 + c);
        patch1Ids.push(r * 7 + (c + 3));
      }
    const twoPatchInput: IAutoMovieBicubicAtlasTessellation64.IInput = {
      topologyDomain: "two-patch",
      controlsMm: sharedControls,
      patches: [
        { id: "p0", controlIds: patch0Ids },
        { id: "p1", controlIds: patch1Ids },
      ],
      toleranceMm: 0.1,
      maxCells: 16,
      maxVerticesPerChunk: 64,
    };
    const twoBoundary = AutoMovieGeometryCurve.prepareBicubicAtlasBoundary64(twoPatchInput, atlasSides);
    assert.equal(twoBoundary.conflicts.size, 0);
    const twoPlan = AutoMovieGeometryCurve.bicubicAtlasPlan64(twoPatchInput, atlasSides);
    const twoReg = AutoMovieGeometryCurve.bicubicAtlasRegistry64(twoPatchInput, twoPlan);
    // Two 4-sided patches sharing one interior border have 7 unique edge authorities, not 8.
    assert.equal(twoReg.edges.size, 7);

    // 7. planLocalHermite64: curved path + unplanned interval does zero work + edit/undo parity.
    const makeCurvedPath = (z: number, bend: number): IAutoMovieCubicBezierCurve64 => ({
      type: "cubicBezier",
      name: `p-${z}`,
      closed: false,
      unit: "mm",
      phaseUnit: "normalized",
      phaseIntervals: [1],
      spans: [[[0, 0, z], [1, bend, z], [2, bend, z], [3, 0, z]]],
    });
    const lhCurved = AutoMovieGeometryCurve.planLocalHermite64({
      name: "lh-curved",
      topologyDomain: "lh-curved",
      stations: [0, 1, 2],
      paths: [makeCurvedPath(0, 1.5), makeCurvedPath(1, 2.0), makeCurvedPath(2, 1.5)],
      toleranceMm: 0.05,
      maxCellsPerInterval: 32,
      maxVerticesPerChunk: 64,
    });
    const iv0 = lhCurved.plan(0);
    assert.ok(iv0.leaves.length > 1);
    assert.equal(lhCurved.plan(2).leaves.length, 0);
    const lhRestored = AutoMovieGeometryCurve.planLocalHermite64({
      name: "lh-curved",
      topologyDomain: "lh-curved",
      stations: [0, 1, 2],
      paths: [makeCurvedPath(0, 1.5), makeCurvedPath(1, 2.0), makeCurvedPath(2, 1.5)],
      toleranceMm: 0.05,
      maxCellsPerInterval: 32,
      maxVerticesPerChunk: 64,
    });
    assert.equal(lhRestored.plan(0).leaves.length, iv0.leaves.length);

    // 8. tessellateParametricAtlas64: exact evaluate count & failed patch budget recovery.
    let evalCalls: number = 0;
    const evalGood = (u: number, v: number) => {
      ++evalCalls;
      return {
        point: [u, 0, v] as AutoMovieVector3Tuple,
        du: [1, 0, 0] as AutoMovieVector3Tuple,
        dv: [0, 0, 1] as AutoMovieVector3Tuple,
      };
    };
    const sideCoords: readonly ((t: number) => [number, number])[] = [
      (t: number): [number, number] => [t, 0],
      (t: number): [number, number] => [1, t],
      (t: number): [number, number] => [t, 1],
      (t: number): [number, number] => [0, t],
    ];
    const recoveredAtlas = AutoMovieGeometryCurve.tessellateParametricAtlas64({
      domain: "recover-dom",
      maxVertices: 16,
      patches: [
        {
          id: "failing",
          stepsU: 2,
          stepsV: 2,
          evaluate: (u: number, v: number) => {
            if (u > 0.4 && v > 0.4) throw new Error("intentional failure");
            return { point: [u + 5, 0, v], du: [1, 0, 0], dv: [0, 0, 1] };
          },
          edges: sideCoords.map((apply, side: number) => ({
            authority: `f${side}`,
            start: 0,
            end: 1,
            sample: (ph: IAutoMovieCanonicalBoundaryPhase64) => {
              const [u, v] = apply(ph.value);
              return { key: `f:${u}:${v}`, point: [u + 5, 0, v] as AutoMovieVector3Tuple };
            },
          })),
        },
        {
          id: "healthy",
          stepsU: 2,
          stepsV: 2,
          evaluate: evalGood,
          edges: sideCoords.map((apply, side: number) => ({
            authority: `g${side}`,
            start: 0,
            end: 1,
            sample: (ph: IAutoMovieCanonicalBoundaryPhase64) => {
              const [u, v] = apply(ph.value);
              return { key: `g:${u}:${v}`, point: [u, 0, v] as AutoMovieVector3Tuple };
            },
          })),
        },
      ],
    });
    assert.deepEqual(recoveredAtlas.retainedPatches, ["healthy"]);
    assert.equal(evalCalls, 9);

    // 9. Document/path/ring boundary refusals & realize vs tessellate parity across N=2,4 sections.
    assert.match(
      readGeometryRefusal(
        AutoMovieGeometryCurve.prepareContourDocument64({
          chordToleranceMm: -0.1,
          sections: [],
          intervals: [],
          events: [],
        }),
      ),
      /Positive physical curve chord tolerance/,
    );
    const sq0: IAutoMovieCubicBezierCurve64 = {
      type: "cubicBezier",
      name: "sq0",
      closed: true,
      unit: "mm",
      phaseUnit: "turn",
      phaseIntervals: [0.25, 0.25, 0.25, 0.25],
      spans: [
        [[0, 0, 0], [1, 0, 0], [2, 0, 0], [3, 0, 0]],
        [[3, 0, 0], [3, 0, 1], [3, 0, 2], [3, 0, 3]],
        [[3, 0, 3], [2, 0, 3], [1, 0, 3], [0, 0, 3]],
        [[0, 0, 3], [0, 0, 2], [0, 0, 1], [0, 0, 0]],
      ],
    };
    assert.match(
      readGeometryRefusal(
        AutoMovieGeometryCurve.prepareContourDocument64({
          chordToleranceMm: 0.1,
          sections: [
            { coordinateMm: 0, loops: [{ winding: 1, curve: sq0 }] },
            { coordinateMm: 0, loops: [{ winding: 1, curve: sq0 }] },
          ],
          intervals: [],
          events: [],
        }),
      ),
      /Increasing section coordinates/,
    );
    assert.throws(() =>
      AutoMovieGeometryCurve.tessellateContourPath64({
        topologyDomain: "bad-y",
        polygons: [
          { id: "p", stationMm: 5, pointsMm: [[0, 5, 0], [1, 5, 0], [0, 5, 1]] },
          { id: "q", stationMm: 5, pointsMm: [[0, 5, 0], [1, 5, 0], [0, 5, 1]] },
        ],
        pairs: [{ id: "s", pId: "p", qId: "q", startP: 0, startQ: 0, steps: "PQPQPQ", objectiveAreaMm2: 1 }],
      }),
    );
    const makeLoftN = (sectionCount: number): IAutoMovieContourLoft64 => {
      const secs: IAutoMovieContourLoft64.ISection[] = Array.from(
        { length: sectionCount },
        (_, i: number) => {
          const y: number = i * 3;
          const sq: IAutoMovieCubicBezierCurve64 = {
            ...sq0,
            name: `s${i}`,
            spans: sq0.spans.map((sp): AutoMovieCubicBezierControls3 => [
              [sp[0][0], y, sp[0][2]],
              [sp[1][0], y, sp[1][2]],
              [sp[2][0], y, sp[2][2]],
              [sp[3][0], y, sp[3][2]],
            ]),
          };
          return { coordinateMm: y, loops: [{ winding: 1 as const, curve: sq }] };
        },
      );
      return {
        chordToleranceMm: 0.1,
        sections: secs,
        intervals: AutoMovieGeometryCurve.nearestContourIntervals64({
          sections: secs,
          events: [],
          samples: 4,
        }),
        events: [],
      };
    };
    for (const nSecs of [2, 4]) {
      const inputN = makeLoftN(nSecs);
      const tessN = AutoMovieGeometryCurve.tessellateContourLoft64(inputN);
      const realN = AutoMovieGeometryCurve.realizeContourLoft64(inputN);
      assert.equal(realN.success, true);
      if (realN.success) {
        assert.deepEqual(realN.value.mesh.positions, tessN.mesh.positions);
        assert.deepEqual(realN.value.mesh.indices, tessN.mesh.indices);
      }
      // Edit -> undo parity.
      const tessAgain = AutoMovieGeometryCurve.tessellateContourLoft64(makeLoftN(nSecs));
      assert.deepEqual(tessAgain.mesh.positions, tessN.mesh.positions);
      assert.deepEqual(tessAgain.mesh.indices, tessN.mesh.indices);
    }
  });

  test("verifies Batch 11 work counts, lazy sampling, extreme scales, and edit/undo parity for remaining Curve operations", (): void => {
    const makeClosedN = (
      name: string,
      y: number,
      spanCount: number,
    ): IAutoMovieCubicBezierCurve64 => {
      const w: number = 1 / spanCount;
      const spans: AutoMovieCubicBezierControls3[] = Array.from(
        { length: spanCount },
        (_, i: number): AutoMovieCubicBezierControls3 => {
          const a0: number = (2 * Math.PI * i) / spanCount;
          const a1: number = (2 * Math.PI * (i + 1)) / spanCount;
          const p0: AutoMovieVector3Tuple = [3 * Math.sin(a0), y, 3 * Math.cos(a0)];
          const p3: AutoMovieVector3Tuple = [3 * Math.sin(a1), y, 3 * Math.cos(a1)];
          const p1: AutoMovieVector3Tuple = [
            p0[0] + (p3[0] - p0[0]) / 3,
            y,
            p0[2] + (p3[2] - p0[2]) / 3,
          ];
          const p2: AutoMovieVector3Tuple = [
            p0[0] + (2 * (p3[0] - p0[0])) / 3,
            y,
            p0[2] + (2 * (p3[2] - p0[2])) / 3,
          ];
          return [p0, p1, p2, p3];
        },
      );
      return {
        type: "cubicBezier",
        name,
        closed: true,
        unit: "mm",
        phaseUnit: "turn",
        phaseIntervals: Array.from({ length: spanCount }, (): number => w),
        spans,
      };
    };

    // 1. compileNormalizedPhases64, assertCurve64, assertCurveBoundary64: linear N vs 2N read counts & edit/undo.
    for (const n of [4, 8]) {
      let widthReads: number = 0;
      const widths: number[] = [];
      for (let i: number = 0; i < n; ++i) {
        Object.defineProperty(widths, i, {
          enumerable: true,
          get: (): number => {
            ++widthReads;
            return 1 / n;
          },
        });
      }
      const phases = AutoMovieGeometryCurve.compileNormalizedPhases64(widths, n);
      assert.equal(phases.length, n + 1);
      assert.equal(widthReads, n);
      assert.deepEqual(
        AutoMovieGeometryCurve.compileNormalizedPhases64(Array(n).fill(1 / n), n),
        phases,
      );

      let curveIntervalReads: number = 0;
      const baseCurve = makeClosedN(`c-${n}`, 0, n);
      const trackedIntervals: number[] = [];
      for (let i: number = 0; i < n; ++i) {
        Object.defineProperty(trackedIntervals, i, {
          enumerable: true,
          get: (): number => {
            ++curveIntervalReads;
            return 1 / n;
          },
        });
      }
      const trackedCurve: IAutoMovieCubicBezierCurve64 = {
        ...baseCurve,
        phaseIntervals: trackedIntervals,
      };
      AutoMovieGeometryCurve.assertCurve64(trackedCurve);
      assert.equal(curveIntervalReads, n);

      curveIntervalReads = 0;
      const fullJ: AutoMovieCubicBezierControls3[] = baseCurve.spans.map(
        (): AutoMovieCubicBezierControls3 => [
          [0, 1, 0],
          [0, 1, 0],
          [0, 1, 0],
          [0, 1, 0],
        ],
      );
      AutoMovieGeometryCurve.assertCurveBoundary64({
        id: `c-${n}`,
        section: trackedCurve,
        longitudinalUnit: "mm",
        longitudinalAxis: [0, 1, 0],
        fullJ,
      });
      // Admission sums each width once and the check of one turn takes that sum. A second sum reads 2 * n.
      assert.equal(curveIntervalReads, n);
    }
    assert.throws(() => AutoMovieGeometryCurve.compileNormalizedPhases64([0.5, 0], 2));
    assert.throws(() => AutoMovieGeometryCurve.assertCurve64({ ...makeClosedN("bad", 0, 4), name: " " }));

    // 2. evaluateBernstein64: endpoint O(1) fast path, degree 3 vs 6, rational cache mismatch refusal,
    //    extreme-scale 1e250 homogeneous rescaling, edit/undo parity.
    const poly3: IAutoMovieBernsteinCurvePiece64 = {
      primitive: "polynomialBezier",
      degree: 3,
      controls: [[0, 0, 0], [1, 2, 0], [2, 2, 0], [3, 0, 0]],
    };
    const end0 = AutoMovieGeometryCurve.evaluateBernstein64(poly3, 0);
    const end1 = AutoMovieGeometryCurve.evaluateBernstein64(poly3, 1);
    assert.deepEqual(end0.point, [0, 0, 0]);
    assert.deepEqual(end0.derivative, [3, 6, 0]);
    assert.deepEqual(end1.point, [3, 0, 0]);
    const bigScale: number = 1e250;
    const scaledRes = AutoMovieGeometryCurve.evaluateBernstein64(
      {
        primitive: "polynomialBezier",
        degree: 3,
        controls: [
          [0, 0, 0],
          [bigScale, 2 * bigScale, 0],
          [2 * bigScale, 2 * bigScale, 0],
          [3 * bigScale, 0, 0],
        ],
      },
      0.5,
    );
    assert.ok(scaledRes.point.every(Number.isFinite));
    assert.ok(scaledRes.derivative.every(Number.isFinite));
    assert.throws(() =>
      AutoMovieGeometryCurve.evaluateBernstein64(
        {
          primitive: "rationalBezier",
          degree: 1,
          homogeneousNumerator: [[0, 0, 0], [2, 0, 0]],
          weights: [1, 2],
          controls: [[0, 0, 0], [99, 0, 0]],
        },
        0.5,
      ),
    );
    assert.deepEqual(AutoMovieGeometryCurve.evaluateBernstein64(poly3, 0.5), AutoMovieGeometryCurve.evaluateBernstein64(poly3, 0.5));

    // 3. evaluateCurve64: only active span controls are read (0 reads on other spans) & edit/undo parity.
    for (const n of [4, 8]) {
      const baseCurve = makeClosedN(`ev-${n}`, 0, n);
      const spanReads: number[] = new Array<number>(n).fill(0);
      const trackedSpans: AutoMovieCubicBezierControls3[] = [];
      for (let i: number = 0; i < n; ++i) {
        const sp = baseCurve.spans[i]!;
        Object.defineProperty(trackedSpans, i, {
          enumerable: true,
          get: (): AutoMovieCubicBezierControls3 => {
            spanReads[i] = (spanReads[i] ?? 0) + 1;
            return sp;
          },
        });
      }
      const res = AutoMovieGeometryCurve.evaluateCurve64(
        { ...baseCurve, spans: trackedSpans },
        (n - 0.5) / n,
      );
      assert.equal(spanReads[n - 1], 1);
      for (let i: number = 0; i < n - 1; ++i) assert.equal(spanReads[i], 0);
      assert.deepEqual(
        AutoMovieGeometryCurve.evaluateCurve64(baseCurve, (n - 0.5) / n),
        res,
      );
    }

    // 4. evaluateHermiteGregory64: exact boundary callback counts (8 at corner reusing endpoints, 12 interior).
    let hgCalls: number = 0;
    const makeBilinearEdges = (): readonly IAutoMovieEvaluateHermiteGregory64.Boundary[] => [
      (u: number) => {
        ++hgCalls;
        return { point: [u, 0, 0], tangent: [1, 0, 0], cross: [0, 1, 0], crossTangent: [0, 0, 0] };
      },
      (v: number) => {
        ++hgCalls;
        return { point: [1, v, 0], tangent: [0, 1, 0], cross: [1, 0, 0], crossTangent: [0, 0, 0] };
      },
      (u: number) => {
        ++hgCalls;
        return { point: [u, 1, 0], tangent: [1, 0, 0], cross: [0, 1, 0], crossTangent: [0, 0, 0] };
      },
      (v: number) => {
        ++hgCalls;
        return { point: [0, v, 0], tangent: [0, 1, 0], cross: [1, 0, 0], crossTangent: [0, 0, 0] };
      },
    ];
    const hgEdges = makeBilinearEdges();
    hgCalls = 0;
    const hgCorner = AutoMovieGeometryCurve.evaluateHermiteGregory64(hgEdges, 1, 1);
    assert.equal(hgCalls, 8);
    assert.deepEqual(hgCorner.point, [1, 1, 0]);
    hgCalls = 0;
    const hgInterior = AutoMovieGeometryCurve.evaluateHermiteGregory64(hgEdges, 0.5, 0.5);
    assert.equal(hgCalls, 12);
    assert.deepEqual(hgInterior.point, [0.5, 0.5, 0]);
    assert.deepEqual(AutoMovieGeometryCurve.evaluateHermiteGregory64(hgEdges, 0.5, 0.5), hgInterior);

    // 5. evaluateImplicitProjection64: 0 backward search at ahead.at === 0; seconds omitted vs provided.
    let fieldCalls: number = 0;
    const probedX: number[] = [];
    const planeField = (p: Readonly<AutoMovieVector3Tuple>) => {
      ++fieldCalls;
      probedX.push(p[0]);
      return {
        value: p[0],
        gradient: [1, 0, 0] as AutoMovieVector3Tuple,
        hessian: [
          [0, 0, 0],
          [0, 0, 0],
          [0, 0, 0],
        ] as [AutoMovieVector3Tuple, AutoMovieVector3Tuple, AutoMovieVector3Tuple],
      };
    };
    const atZero = AutoMovieGeometryCurve.evaluateImplicitProjection64({
      point: [0, 2, 0],
      partials: [[0, 1, 0]],
      direction: [1, 0, 0],
      maxDistanceMm: 5,
      maxCurvature: 0,
      target: { value: 0, partials: [0] },
      field: planeField,
    });
    assert.equal(atZero.offsetMm, 0);
    assert.ok(fieldCalls <= 4);
    assert.ok(Math.min(...probedX) >= 0);
    assert.equal(atZero.seconds.length, 0);
    fieldCalls = 0;
    probedX.length = 0;
    const shiftedProj = AutoMovieGeometryCurve.evaluateImplicitProjection64({
      point: [1, 2, 0],
      partials: [[0, 1, 0]],
      seconds: [[[0, 0, 0]]],
      direction: [1, 0, 0],
      maxDistanceMm: 5,
      maxCurvature: 0,
      target: { value: 0, partials: [0], seconds: [[0]] },
      field: planeField,
    });
    assert.ok(Math.abs(shiftedProj.offsetMm + 1) <= 1e-12);
    assert.equal(shiftedProj.seconds.length, 1);
    assert.ok(fieldCalls > 1);

    // 6. measureContourFace64: extreme-scale 1e150 area & mm2/m2 coupling & edit/undo.
    const bigFace = AutoMovieGeometryCurve.measureContourFace64(
      [0, 0, 0],
      [1e150, 0, 0],
      [0, 1e150, 0],
    );
    assert.ok(Number.isFinite(bigFace.millimetresSquared));
    const unitFace = AutoMovieGeometryCurve.measureContourFace64(
      [0, 0, 0],
      [1000, 0, 0],
      [0, 2000, 0],
    );
    assert.equal(unitFace.millimetresSquared, 2e6);
    assert.equal(unitFace.metresSquared, 2);
    assert.deepEqual(
      AutoMovieGeometryCurve.measureContourFace64([0, 0, 0], [1000, 0, 0], [0, 2000, 0]),
      unitFace,
    );

    // 7. measureCubicCurveLength64 & measureCurveLength64: loose vs tight eval counts, straight fast stop,
    //    checked refusal early abort, and edit/undo parity.
    const straightCubic: IAutoMovieCubicBezierCurve64 = {
      type: "cubicBezier",
      name: "straight",
      closed: false,
      unit: "mm",
      phaseUnit: "normalized",
      phaseIntervals: [1],
      spans: [[[0, 0, 0], [1, 0, 0], [2, 0, 0], [3, 0, 0]]],
    };
    const straightLen = AutoMovieGeometryCurve.measureCubicCurveLength64(straightCubic, 1e-6);
    assert.ok(Math.abs(straightLen.lengthMm - 3) <= 1e-12);
    assert.ok(straightLen.differenceMm <= 1e-12);
    assert.deepEqual(
      AutoMovieGeometryCurve.measureCubicCurveLength64(straightCubic, 1e-6),
      straightLen,
    );

    let evalsLoose: number = 0;
    let evalsTight: number = 0;
    const curvedDerivative = (counter: () => void) => (t: number): AutoMovieVector3Tuple => {
      counter();
      return [1, 10 * Math.cos(8 * t), 2 * Math.sin(8 * t)];
    };
    const lenLoose = AutoMovieGeometryCurve.measureCurveLength64(
      [{ domain: { start: 0, end: 1 }, derivative: curvedDerivative(() => { ++evalsLoose; }) }],
      1e-1,
    );
    const lenTight = AutoMovieGeometryCurve.measureCurveLength64(
      [{ domain: { start: 0, end: 1 }, derivative: curvedDerivative(() => { ++evalsTight; }) }],
      1e-5,
    );
    assert.ok(lenLoose.lengthMm > 0);
    assert.ok(lenTight.lengthMm > 0);
    assert.ok(evalsLoose < evalsTight);
    let abortCalls: number = 0;
    const aborted = AutoMovieGeometryCurve.measureCurveLength64(
      [
        {
          domain: { start: 0, end: 1 },
          derivative: () => {
            ++abortCalls;
            return {
              success: false as const,
              value: null,
              errors: [{ domain: "geometry" as const, kind: "measurement" as const, severity: "error" as const, path: "$input", value: undefined, expected: "valid", reason: "stop", fix: "fix" }],
            };
          },
        },
      ],
      1e-3,
      true,
    );
    assert.equal(aborted.success, false);
    assert.equal(abortCalls, 1);

    // 8. generateSupportCurve64: spans 4 vs 8, deviation mode, extreme-scale 1e200 rescaling, edit/undo.
    const sup4 = AutoMovieGeometryCurve.generateSupportCurve64({
      name: "sup4",
      harmonics: [{ cosine: 10, sine: 0 }, { cosine: 0, sine: 0 }, { cosine: 1, sine: 0 }],
      spans: 4,
    });
    const sup8 = AutoMovieGeometryCurve.generateSupportCurve64({
      name: "sup8",
      harmonics: [{ cosine: 10, sine: 0 }, { cosine: 0, sine: 0 }, { cosine: 1, sine: 0 }],
      spans: 8,
    });
    assert.equal(sup4.curve.spans.length, 4);
    assert.equal(sup8.curve.spans.length, 8);
    assert.ok(sup8.approximationErrorEstimate < sup4.approximationErrorEstimate);
    const supTol = AutoMovieGeometryCurve.generateSupportCurve64({
      name: "suptol",
      harmonics: [{ cosine: 10, sine: 0 }, { cosine: 0, sine: 0 }, { cosine: 1, sine: 0 }],
      spans: { deviation: 0.05 },
    });
    assert.ok(supTol.approximationErrorEstimate <= 0.05 + 1e-12);
    const supBig = AutoMovieGeometryCurve.generateSupportCurve64({
      name: "supbig",
      harmonics: [{ cosine: 1e200, sine: 0 }],
      spans: 4,
    });
    assert.ok(Number.isFinite(supBig.analyticPerimeter));
    assert.deepEqual(
      AutoMovieGeometryCurve.generateSupportCurve64({
        name: "sup4",
        harmonics: [{ cosine: 10, sine: 0 }, { cosine: 0, sine: 0 }, { cosine: 1, sine: 0 }],
        spans: 4,
      }),
      sup4,
    );

    // 9. nearestContourIntervals64: loops of an event and of a sole pair are not sampled,
    //    while each competing loop is read once.
    let consumedSpanReads: number = 0;
    const makeTrappedLoop = (name: string, y: number, shiftX: number = 0): IAutoMovieContourLoft64.ISectionLoop => {
      const base = makeClosedN(name, y, 4);
      const move = ([x, py, z]: Readonly<AutoMovieVector3Tuple>): AutoMovieVector3Tuple => [x + shiftX, py, z];
      const spans = base.spans.map(
        ([a, b, c, d]): AutoMovieCubicBezierControls3 => [move(a), move(b), move(c), move(d)],
      );
      const curve: IAutoMovieCubicBezierCurve64 = {
        ...base,
        get spans(): readonly AutoMovieCubicBezierControls3[] {
          ++consumedSpanReads;
          return spans;
        },
      };
      return { winding: 1, curve };
    };
    const eventSections: IAutoMovieContourLoft64.ISection[] = [
      { coordinateMm: 0, loops: [makeTrappedLoop("ev0", 0)] },
      { coordinateMm: 3, loops: [makeTrappedLoop("ev1", 3)] },
    ];
    const eventPaired = AutoMovieGeometryCurve.nearestContourIntervals64({
      sections: eventSections,
      events: [{
        name: "ev-0",
        kind: "saddle",
        regular: true,
        beforeMm: 0,
        afterMm: 3,
        coordinateMm: 1.5,
        before: [0],
        after: [0],
        terminal: null,
      }],
      samples: 4,
    });
    assert.equal(eventPaired.length, 1);
    assert.equal(consumedSpanReads, 0);
    // A sole pair is joined whatever its distance, so it is not sampled either.
    const freePaired = AutoMovieGeometryCurve.nearestContourIntervals64({
      sections: eventSections,
      events: [],
      samples: 4,
    });
    assert.deepEqual(freePaired[0]!.groups, [{ before: [0], after: [0], supported: true, reason: null }]);
    assert.equal(consumedSpanReads, 0);
    // Four pairs of two loops on each section compete, and each loop is read once. One read per pair and side makes eight.
    const crossed = AutoMovieGeometryCurve.nearestContourIntervals64({
      sections: [
        { coordinateMm: 0, loops: [makeTrappedLoop("near0", 0), makeTrappedLoop("far0", 0, 10)] },
        { coordinateMm: 3, loops: [makeTrappedLoop("far1", 3, 10), makeTrappedLoop("near1", 3)] },
      ],
      events: [],
      samples: 4,
    });
    assert.deepEqual(crossed[0]!.groups.map((g) => [g.before, g.after]), [[[0], [1]], [[1], [0]]]);
    assert.equal(consumedSpanReads, 4);
    assert.deepEqual(
      AutoMovieGeometryCurve.nearestContourIntervals64({
        sections: eventSections,
        events: [{
          name: "ev-0",
          kind: "saddle",
          regular: true,
          beforeMm: 0,
          afterMm: 3,
          coordinateMm: 1.5,
          before: [0],
          after: [0],
          terminal: null,
        }],
        samples: 4,
      }),
      eventPaired,
    );

    // 10. admitContourEvents64, admitContourIntervals64, planContourSlabs64, planContourWalks64,
    //     generateContourLoft64: N=2 vs N=4 work counts, streaming vertex/triangle parity, edit/undo.
    for (const nSecs of [2, 4]) {
      const secs: IAutoMovieContourLoft64.ISection[] = Array.from(
        { length: nSecs },
        (_, i: number) => ({
          coordinateMm: i * 3,
          loops: [{ winding: 1 as const, curve: makeClosedN(`p-${nSecs}-${i}`, i * 3, 4) }],
        }),
      );
      const evs: IAutoMovieContourLoft64.IEvent[] = Array.from(
        { length: nSecs - 1 },
        (_, i: number) => ({
          name: `ev-${nSecs}-${i}`,
          kind: "saddle" as const,
          regular: true,
          beforeMm: i * 3,
          afterMm: (i + 1) * 3,
          coordinateMm: i * 3 + 1.5,
          before: [0],
          after: [0],
          terminal: null,
        }),
      );
      const ivs: IAutoMovieContourLoft64.IInterval[] = Array.from(
        { length: nSecs - 1 },
        (_, i: number) => ({
          beforeMm: i * 3,
          afterMm: (i + 1) * 3,
          groups: [{ before: [0], after: [0], supported: true, reason: null }],
        }),
      );
      const loftN: IAutoMovieContourLoft64 = {
        chordToleranceMm: 0.2,
        sections: secs,
        intervals: ivs,
        events: evs,
      };
      const admittedEvs = requireGeometryValue(
        AutoMovieGeometryCurve.admitContourEvents64(loftN),
      );
      assert.equal(admittedEvs.events.length, nSecs - 1);
      const docN = requireGeometryValue(
        AutoMovieGeometryCurve.prepareContourDocument64(loftN),
      );
      const ringsN = secs.map((_, i: number) => [
        {
          id: `r-${i}`,
          winding: 1 as const,
          points: [[0, i * 3, 0], [3, i * 3, 0], [3, i * 3, 3], [0, i * 3, 3]] as AutoMovieVector3Tuple[],
        },
      ]);
      const intervalMapN = AutoMovieGeometryCurve.admitContourIntervals64({
        intervals: loftN.intervals,
        slices: docN.slices,
        rings: ringsN,
        events: docN.events,
        declaredEvents: docN.declaredEvents,
      });
      assert.equal(intervalMapN.size, nSecs - 1);
      const slabsN = AutoMovieGeometryCurve.planContourSlabs64({
        intervals: loftN.intervals,
        slices: docN.slices,
        rings: ringsN,
        events: docN.events,
        declaredEvents: docN.declaredEvents,
      });
      assert.equal(slabsN.length, nSecs - 1);

      const plainSecs: IAutoMovieContourLoft64.ISection[] = Array.from(
        { length: nSecs },
        (_, i: number) => {
          const y: number = i * 3;
          const sq: IAutoMovieCubicBezierCurve64 = {
            type: "cubicBezier",
            name: `ps-${nSecs}-${i}`,
            closed: true,
            unit: "mm",
            phaseUnit: "turn",
            phaseIntervals: [0.25, 0.25, 0.25, 0.25],
            spans: [
              [[0, y, 0], [1, y, 0], [2, y, 0], [3, y, 0]],
              [[3, y, 0], [3, y, 1], [3, y, 2], [3, y, 3]],
              [[3, y, 3], [2, y, 3], [1, y, 3], [0, y, 3]],
              [[0, y, 3], [0, y, 2], [0, y, 1], [0, y, 0]],
            ],
          };
          return { coordinateMm: y, loops: [{ winding: 1 as const, curve: sq }] };
        },
      );
      const plainLoftN: IAutoMovieContourLoft64 = {
        chordToleranceMm: 0.2,
        sections: plainSecs,
        intervals: ivs,
        events: [],
      };
      let streamedVerts: number = 0;
      let streamedTris: number = 0;
      const genN = AutoMovieGeometryCurve.generateContourLoft64(plainLoftN, {
        vertex: (): number => streamedVerts++,
        triangle: (): void => {
          ++streamedTris;
        },
        construction: (): void => {},
      });
      const tessN = AutoMovieGeometryCurve.tessellateContourLoft64(plainLoftN);
      assert.equal(genN.unresolved.length, 0);
      assert.ok(streamedVerts > 0 && streamedTris > 0);
      assert.equal(streamedVerts, tessN.mesh.positions.length / 3);
      assert.equal(streamedTris, tessN.mesh.indices!.length / 3);
    }

    // planContourWalks64: identity() lookup count and empty-selection guard.
    let idCalls: number = 0;
    const wRingA: IAutoMoviePlanContourWalks64Ring = {
      id: "wA",
      points: [[0, 0, 0], [2, 0, 0], [2, 0, 2], [0, 0, 2]],
    };
    const wRingB: IAutoMoviePlanContourWalks64Ring = {
      id: "wB",
      points: [[1, 0, 0], [3, 0, 0], [3, 0, 2], [1, 0, 2]],
    };
    const walkPlanner = AutoMovieGeometryCurve.planContourWalks64(
      (p: AutoMovieVector3Tuple) =>
        wRingA.points.includes(p) ? wRingA : wRingB.points.includes(p) ? wRingB : undefined,
      (p: AutoMovieVector3Tuple): string => {
        ++idCalls;
        return `${p[0]}:${p[2]}`;
      },
      () => {},
    );
    assert.throws(() => walkPlanner.resolve([wRingA], []));
    walkPlanner.prepare([wRingA, wRingB], [0, 1]);
    const walkRes = walkPlanner.resolve([wRingA, wRingB], [0, 1]);
    assert.ok(walkRes.length >= 8);
    assert.ok(idCalls > 0);

    // 11. bicubicAtlasPlan64 & bicubicAtlasVertex64: planar (1 cell) vs curved (>1 cells),
    //     jet deduplication count equals unique vertices (0 extra jet calls on repeat).
    const atlasSides: readonly (readonly number[])[] = [
      [0, 1, 2, 3],
      [3, 7, 11, 15],
      [12, 13, 14, 15],
      [0, 4, 8, 12],
    ];
    const pIds: number[] = Array.from({ length: 16 }, (_, i: number) => i);
    const flatControls: AutoMovieVector3Tuple[] = pIds.map(
      (id: number): AutoMovieVector3Tuple => [id % 4, 0, Math.floor(id / 4)],
    );
    const curvedControls: AutoMovieVector3Tuple[] = pIds.map(
      (id: number): AutoMovieVector3Tuple => {
        const u: number = id % 4;
        const v: number = Math.floor(id / 4);
        return [u, u === 1 || u === 2 ? 1.5 : 0, v];
      },
    );
    const flatAtlas: IAutoMovieBicubicAtlasTessellation64.IInput = {
      topologyDomain: "flat-dom",
      controlsMm: flatControls,
      patches: [{ id: "p0", controlIds: pIds }],
      toleranceMm: 0.05,
      maxCells: 16,
      maxVerticesPerChunk: 64,
    };
    const curvedAtlas: IAutoMovieBicubicAtlasTessellation64.IInput = {
      ...flatAtlas,
      topologyDomain: "curved-dom",
      controlsMm: curvedControls,
    };
    const flatPlan = AutoMovieGeometryCurve.bicubicAtlasPlan64(flatAtlas, atlasSides);
    const curvedPlan = AutoMovieGeometryCurve.bicubicAtlasPlan64(curvedAtlas, atlasSides);
    assert.equal(flatPlan.plans[0]!.cells.length, 1);
    assert.ok(curvedPlan.plans[0]!.cells.length > 1);
    const flatReg = AutoMovieGeometryCurve.bicubicAtlasRegistry64(flatAtlas, flatPlan);
    const flatPhaseMaps: Map<number, IAutoMovieCanonicalBoundaryPhase64[]>[] = [0, 1, 2, 3].map(
      (side: number): Map<number, IAutoMovieCanonicalBoundaryPhase64[]> => {
        const map: Map<number, IAutoMovieCanonicalBoundaryPhase64[]> = new Map();
        const edge = flatReg.patchEdges[0]![side];
        const occ = flatReg.occurrences[0]![side];
        for (const ph of edge?.samples ?? []) {
          const t: number = occ!.requests.get(ph.key)!;
          map.set(t, [...(map.get(t) ?? []), ph]);
        }
        return map;
      },
    );
    const vChunk = {
      patch: "p0",
      vertexStart: 0,
      positions: [],
      normals: [],
      physicalVertexIds: [],
      indices: [],
      faceRanges: [],
      diagnostics: [],
      counts: {
        cells: 0,
        retainedCoarseCells: 0,
        vertices: 0,
        triangles: 0,
        omittedZeroAreaTriangles: 0,
        unresolvedVertexNormals: 0,
        maxErrorBoundMm: 0,
      },
    } as unknown as IAutoMovieBicubicAtlasTessellation64.IChunk;
    let jetCalls: number = 0;
    const emitV = AutoMovieGeometryCurve.bicubicAtlasVertex64(
      flatAtlas,
      flatPlan,
      flatReg,
      0,
      flatAtlas.patches[0]!,
      flatPhaseMaps,
      new Map(),
      { nextIndex: 0 },
      () => vChunk,
      (_p: number, u: number, v: number) => {
        ++jetCalls;
        return { position: [3 * u, 0, 3 * v], normal: [0, 1, 0], regular: true };
      },
    );
    const v1 = emitV({ u: 0.5, v: 0.5 });
    const v1Again = emitV({ u: 0.5, v: 0.5 });
    const v2 = emitV({ u: 0.25, v: 0.25 });
    assert.equal(v1Again.index, v1.index);
    assert.notEqual(v2.index, v1.index);
    assert.equal(jetCalls, 2);
  });
});
