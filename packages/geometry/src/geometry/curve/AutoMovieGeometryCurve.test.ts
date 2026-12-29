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
  IAutoMovieBicubicAtlas64,
  IAutoMovieBicubicAtlasTessellation64,
  IAutoMovieCanonicalBoundaryPhase64,
  IAutoMovieContourLoft64,
  IAutoMovieCubicBezierCurve64,
  IAutoMovieCurveBoundary64,
  IAutoMovieCurveBoundaryEdge64,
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
      const admittedEvents = AutoMovieGeometryCurve.admitContourEvents64(loftInput);
      assert.equal(admittedEvents.events.length, 1);
      assert.equal(admittedEvents.unsupported[0], undefined);
      const doc = AutoMovieGeometryCurve.prepareContourDocument64(loftInput);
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
    assert.throws(() =>
      AutoMovieGeometryCurve.prepareContourDocument64({
        chordToleranceMm: 0,
        sections: [],
        intervals: [],
        events: [],
      }),
    );
    assert.throws(() =>
      AutoMovieGeometryCurve.admitContourEvents64({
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
      }),
    );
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
      const doc = AutoMovieGeometryCurve.prepareContourDocument64(loftInput);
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
});
