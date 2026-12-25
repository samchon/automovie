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
  AutoMovieVector3Tuple,
  IAutoMovieCubicBezierCurve64,
  IAutoMovieCurveBoundary64,
  IAutoMovieCurveBoundaryEdge64,
} from "@automovie/interface";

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
    assert.ok(throwsError((): number => scalar.at(3)), "scalar rejects extrapolation");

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
    assert.ok(throwsError((): unknown =>
          AutoMovieGeometryCurve.tessellateParametricAtlas64({
            domain: "empty-atlas",
            patches: [],
            maxVertices: 0,
          }),
        ), "atlas rejects an out-of-domain vertex budget");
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
    assert.ok(throwsError((): void =>
        AutoMovieGeometryCurve.assertCurve64({
          ...finite,
          phaseIntervals: [0.5, 0.5],
        }),
      ), "primitive rejects a phase partition without one width per span");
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
    assert.ok(throwsError((): void =>
        AutoMovieGeometryCurve.assertCurveBoundary64({
          ...boundary,
          fullJ: [...boundary.fullJ, ...boundary.fullJ],
        }),
      ), "boundary rejects a fullJ field without one row per span");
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
    assert.ok(throwsError((): IAutoMovieCurveBoundary64 =>
        context.bind("consumer", "child", { ...publication }),
      ), "copied publication rejected");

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
});
