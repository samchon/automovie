import type {
  IAutoMovieDrawingFrame,
  IAutoMovieDrawingPoint,
  IAutoMovieDrawingTriangle,
  IAutoMovieOpeningArc,
  IAutoMovieOpeningProfile,
  IAutoMoviePlanarPoint,
} from "@automovie/interface";

import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import {
  throwsError,
} from "../../../../tooling/test-runner/src/support/throwsError";
import { assert, describe, test } from "../../../../tooling/test-runner/src/support/unit";
import { AutoMovieEngineDrawing } from "../index";

describe("AutoMovieEngineDrawing", (): void => {
  test("clips triangles at the drawing plane", (): void => {
    /** The plane z = 0 whose normal +Z faces the viewer. */
    const FRAME: IAutoMovieDrawingFrame = {
      origin: { x: 0, y: 0, z: 0 },
      right: { x: 1, y: 0, z: 0 },
      up: { x: 0, y: 1, z: 0 },
      normal: { x: 0, y: 0, z: 1 },
    };

    const behind: IAutoMovieDrawingTriangle = {
      a: { x: 0, y: 0, z: -1 },
      b: { x: 1, y: 0, z: -1 },
      c: { x: 0, y: 1, z: -1 },
    };
    const ahead: IAutoMovieDrawingTriangle = {
      a: { x: 0, y: 0, z: 1 },
      b: { x: 1, y: 0, z: 1 },
      c: { x: 0, y: 1, z: 1 },
    };
    assert.deepEqual(
      AutoMovieEngineDrawing.clipAutoMovieDrawingTriangles(FRAME, [
        behind,
        ahead,
      ]),
      [behind],
      "whole and dropped",
    );
    assert.deepEqual(
      AutoMovieEngineDrawing.clipAutoMovieDrawingTriangles(FRAME, [
        {
          a: { x: 0, y: 0, z: -1 },
          b: { x: 1, y: 0, z: 1 },
          c: { x: 0, y: 1, z: 1 },
        },
      ]),
      [
        {
          a: { x: 0, y: 0, z: -1 },
          b: { x: 0.5, y: 0, z: 0 },
          c: { x: 0, y: 0.5, z: 0 },
        },
      ],
      "a cut triangle",
    );
  });

  test("identifies plan and section cuts", (): void => {
    assert.equal(
      AutoMovieEngineDrawing.autoMovieDrawingHasCut("plan") &&
        AutoMovieEngineDrawing.autoMovieDrawingHasCut("section"),
      true,
      "plan and section cut",
    );
    assert.equal(
      !AutoMovieEngineDrawing.autoMovieDrawingHasCut("elevation"),
      true,
      "elevation does not",
    );
  });

  test("constructs a circular opening arc from its chord and bulge", (): void => {
    /** Rounding of a few trigonometric terms. */
    const ROUNDING: number = 1e-12;

    const arc: IAutoMovieOpeningArc | null =
      AutoMovieEngineDrawing.autoMovieOpeningArc(
        { x: 0, y: 0 },
        { x: 2, y: 0 },
        1,
      );
    assert.equal(
      arc !== null &&
        nclose(arc.center.x, 1, ROUNDING) &&
        nclose(arc.center.y, 0, ROUNDING) &&
        nclose(arc.radius, 1, ROUNDING) &&
        nclose(arc.start, Math.PI, ROUNDING) &&
        nclose(arc.sweep, -Math.PI, ROUNDING),
      true,
      "a half circle",
    );
    assert.deepEqual(
      AutoMovieEngineDrawing.autoMovieOpeningArc(
        { x: 0, y: 0 },
        { x: 2, y: 0 },
        0,
      ),
      null,
      "a straight edge",
    );
    assert.deepEqual(
      AutoMovieEngineDrawing.autoMovieOpeningArc(
        { x: 1, y: 1 },
        { x: 1, y: 1 },
        1,
      ),
      null,
      "no chord",
    );
  });

  test("openingArea and openingExtent measure an opening's outline", (): void => {
    /** A 2 m wide, 1 m tall rectangle, straight edged. */
    const RECTANGLE: IAutoMovieOpeningProfile = {
      outline: [
        { x: 0, y: 0 },
        { x: 2, y: 0 },
        { x: 2, y: 1 },
        { x: 0, y: 1 },
      ],
    };

    assert.deepEqual(
      AutoMovieEngineDrawing.autoMovieOpeningArea(RECTANGLE),
      2,
      "area",
    );
    assert.deepEqual(
      AutoMovieEngineDrawing.autoMovieOpeningExtent(RECTANGLE),
      {
        width: 2,
        height: 1,
      },
      "extent",
    );
    assert.deepEqual(
      AutoMovieEngineDrawing.autoMovieOpeningArea({
        outline: [...RECTANGLE.outline].reverse(),
      }),
      2,
      "clockwise area",
    );
  });

  test("openingHasArc says whether any edge of an opening profile bulges", (): void => {
    /** Three corners of a triangle. */
    const OUTLINE: IAutoMoviePlanarPoint[] = [
      { x: 0, y: 0 },
      { x: 1, y: 0 },
      { x: 0, y: 1 },
    ];

    assert.equal(
      AutoMovieEngineDrawing.autoMovieOpeningHasArc({
        outline: OUTLINE,
        bulges: [0, 0.5, 0],
      }),
      true,
      "a bulge",
    );
    assert.equal(
      !AutoMovieEngineDrawing.autoMovieOpeningHasArc({
        outline: OUTLINE,
        bulges: [0, 0, 0],
      }) && !AutoMovieEngineDrawing.autoMovieOpeningHasArc({ outline: OUTLINE }),
      true,
      "straight edges",
    );
  });

  test("drawingPlaneDistance is the signed distance of a point from the frame's plane", (): void => {
    /** Rounding of one dot product. */
    const ROUNDING: number = 1e-12;

    /** The plane through (0, 1, 0) with normal +Z. */
    const FRAME: IAutoMovieDrawingFrame = {
      origin: { x: 0, y: 1, z: 0 },
      right: { x: 1, y: 0, z: 0 },
      up: { x: 0, y: 1, z: 0 },
      normal: { x: 0, y: 0, z: 1 },
    };

    assert.equal(
      nclose(
        AutoMovieEngineDrawing.autoMovieDrawingPlaneDistance(FRAME, {
          x: 9,
          y: 4,
          z: 2,
        }),
        2,
        ROUNDING,
      ) &&
        nclose(
          AutoMovieEngineDrawing.autoMovieDrawingPlaneDistance(FRAME, {
            x: 0,
            y: 0,
            z: -3,
          }),
          -3,
          ROUNDING,
        ),
      true,
      "signed along the normal",
    );
    assert.equal(
      nclose(
        AutoMovieEngineDrawing.autoMovieDrawingPlaneDistance(FRAME, {
          x: 5,
          y: -7,
          z: 0,
        }),
        0,
        ROUNDING,
      ),
      true,
      "in the plane",
    );
  });

  test("drawingPolygonArea is the shoelace area of a closed ring, unsigned", (): void => {
    const rectangle: IAutoMovieDrawingPoint[] = [
      { x: 0, y: 0 },
      { x: 3, y: 0 },
      { x: 3, y: 2 },
      { x: 0, y: 2 },
    ];
    assert.deepEqual(
      AutoMovieEngineDrawing.autoMovieDrawingPolygonArea(rectangle),
      6,
      "counter-clockwise",
    );
    assert.deepEqual(
      AutoMovieEngineDrawing.autoMovieDrawingPolygonArea(
        [...rectangle].reverse(),
      ),
      6,
      "clockwise",
    );
    assert.deepEqual(
      AutoMovieEngineDrawing.autoMovieDrawingPolygonArea([
        { x: 0, y: 0 },
        { x: 4, y: 0 },
        { x: 0, y: 3 },
      ]),
      6,
      "a triangle",
    );
    assert.deepEqual(
      AutoMovieEngineDrawing.autoMovieDrawingPolygonArea([
        { x: 0, y: 0 },
        { x: 1, y: 1 },
      ]),
      0,
      "two corners",
    );
  });

  test("projects world points onto the drawing frame", (): void => {
    /** Rounding of one dot product. */
    const ROUNDING: number = 1e-12;

    /** A frame at (1, 1, 0) looking along +Z with right +X and up +Y. */
    const FRAME: IAutoMovieDrawingFrame = {
      origin: { x: 1, y: 1, z: 0 },
      right: { x: 1, y: 0, z: 0 },
      up: { x: 0, y: 1, z: 0 },
      normal: { x: 0, y: 0, z: 1 },
    };

    const page: { x: number; y: number } =
      AutoMovieEngineDrawing.projectAutoMovieDrawingPoint(FRAME, {
        x: 4,
        y: 3,
        z: 7,
      });
    assert.equal(
      nclose(page.x, 3, ROUNDING) && nclose(page.y, 2, ROUNDING),
      true,
      "right and up offsets",
    );
  });

  test("drawingRange is the least and greatest of a sequence of values", (): void => {
    assert.deepEqual(
      AutoMovieEngineDrawing.autoMovieDrawingRange([2, -1, 5]),
      { min: -1, max: 5 },
      "minimum and maximum",
    );
    assert.deepEqual(
      AutoMovieEngineDrawing.autoMovieDrawingRange([]),
      {
        min: Infinity,
        max: -Infinity,
      },
      "an empty sequence",
    );
  });

  test("rounds both page coordinates and canonicalizes negative zero", (): void => {
    assert.deepEqual(
      AutoMovieEngineDrawing.roundAutoMovieDrawingPoint({
        x: 0.1234564,
        y: 0.1234566,
      }),
      { x: 0.123456, y: 0.123457 },
      "six decimals",
    );
    assert.equal(
      Object.is(
        AutoMovieEngineDrawing.roundAutoMovieDrawingPoint({ x: -1e-9, y: 0 }).x,
        0,
      ),
      true,
      "no negative zero",
    );
  });

  test("roundDrawingScalar rounds to six decimal places, halves upward, and never returns −0", (): void => {
    assert.deepEqual(
      AutoMovieEngineDrawing.roundAutoMovieDrawingScalar(1.23456749),
      1.234567,
      "down",
    );
    assert.deepEqual(
      AutoMovieEngineDrawing.roundAutoMovieDrawingScalar(1.23456751),
      1.234568,
      "up",
    );
    assert.equal(
      Object.is(
        AutoMovieEngineDrawing.roundAutoMovieDrawingScalar(-0.0000001),
        0,
      ),
      true,
      "no negative zero",
    );
  });

  test("triangulates a simple polygon without changing its area", (): void => {
    /** Rounding of a few areas of small integers. */
    const ROUNDING: number = 1e-12;

    /** Unit-square corners, counter-clockwise. */
    const SQUARE: IAutoMoviePlanarPoint[] = [
      { x: 0, y: 0 },
      { x: 1, y: 0 },
      { x: 1, y: 1 },
      { x: 0, y: 1 },
    ];

    /** An L of area 3 (three unit cells), counter-clockwise and concave. */
    const ELL: IAutoMoviePlanarPoint[] = [
      { x: 0, y: 0 },
      { x: 2, y: 0 },
      { x: 2, y: 1 },
      { x: 1, y: 1 },
      { x: 1, y: 2 },
      { x: 0, y: 2 },
    ];

    /** Sum of the triangles' unsigned areas. */
    function area(
      polygon: readonly IAutoMoviePlanarPoint[],
      triangles: Array<[number, number, number]>,
    ): number {
      return triangles.reduce(
        (sum: number, [i, j, k]: [number, number, number]): number =>
          sum +
          Math.abs(
            (polygon[j]!.x - polygon[i]!.x) * (polygon[k]!.y - polygon[i]!.y) -
              (polygon[j]!.y - polygon[i]!.y) * (polygon[k]!.x - polygon[i]!.x),
          ) /
            2,
        0,
      );
    }

    const square: Array<[number, number, number]> =
      AutoMovieEngineDrawing.triangulateAutoMoviePolygon(SQUARE);
    const reversed: Array<[number, number, number]> =
      AutoMovieEngineDrawing.triangulateAutoMoviePolygon([...SQUARE].reverse());
    assert.equal(
      square.length === 2 &&
        reversed.length === 2 &&
        nclose(area(SQUARE, square), 1, ROUNDING) &&
        nclose(area([...SQUARE].reverse(), reversed), 1, ROUNDING),
      true,
      "a square in both windings",
    );
    const ell: Array<[number, number, number]> =
      AutoMovieEngineDrawing.triangulateAutoMoviePolygon(ELL);
    assert.equal(
      ell.length === 4 && nclose(area(ELL, ell), 3, ROUNDING),
      true,
      "a concave L",
    );
    assert.deepEqual(
      AutoMovieEngineDrawing.triangulateAutoMoviePolygon(SQUARE.slice(0, 3))
        .length,
      1,
      "a triangle",
    );
    assert.equal(
      throwsError(
        () =>
          AutoMovieEngineDrawing.triangulateAutoMoviePolygon(SQUARE.slice(0, 2)),
        "at least 3 corners",
      ),
      true,
      "two corners",
    );
  });
});
