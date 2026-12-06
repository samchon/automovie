import type {
  IAutoMovieParameterizeSweepSection,
  IAutoMovieSweepSection,
  IAutoMovieSweepSectionSuperellipse,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { parameterizeSweepSection } from "./parameterizeSweepSection";

function near(
  actual: IAutoMovieSweepSection.IPoint,
  x: number,
  y: number,
  what: string,
): void {
  assert.ok(
    Math.abs(actual.x - x) <= 1e-12 && Math.abs(actual.y - y) <= 1e-12,
    `${what}: ${actual.x}, ${actual.y}`,
  );
}

function superellipse(
  half: [number, number, number, number],
  exponent: number,
  centre?: IAutoMovieSweepSection.IPoint,
): IAutoMovieSweepSectionSuperellipse {
  return {
    type: "superellipse",
    right: half[0],
    up: half[1],
    left: half[2],
    down: half[3],
    exponents: {
      upperRight: exponent,
      upperLeft: exponent,
      lowerLeft: exponent,
      lowerRight: exponent,
    },
    ...(centre === undefined ? {} : { centre }),
  };
}

const square: IAutoMovieSweepSection.IPoint[] = [
  { x: 1, y: 0 },
  { x: 0, y: 1 },
  { x: -1, y: 0 },
  { x: 0, y: -1 },
];

describe("parameterizeSweepSection", () => {
  test("draws a superellipse quadrant by quadrant from its half-axes", () => {
    const circle: IAutoMovieParameterizeSweepSection.IResult =
      parameterizeSweepSection(superellipse([1, 1, 1, 1], 2));
    assert.equal(circle.segments, 4);
    near(circle.point(0.125), Math.SQRT1_2, Math.SQRT1_2, "circle");
    near(circle.point(1.125), Math.SQRT1_2, Math.SQRT1_2, "wrapped");
    const lopsided: IAutoMovieParameterizeSweepSection.IResult =
      parameterizeSweepSection(superellipse([2, 1, 0.5, 3], 2, { x: 1, y: -1 }));
    near(lopsided.point(0), 3, -1, "right");
    near(lopsided.point(0.25), 1, 0, "up");
    near(lopsided.point(0.5), 0.5, -1, "left");
    near(lopsided.point(0.75), 1, -4, "down");
    // Exponent 1 is the diamond |x| + |y| = 1.
    near(
      parameterizeSweepSection(superellipse([1, 1, 1, 1], 1)).point(0.125),
      0.5,
      0.5,
      "diamond",
    );
  });

  test("runs a polygon straight between corners at equal shares", () => {
    const polygon: IAutoMovieParameterizeSweepSection.IResult =
      parameterizeSweepSection({ type: "polygon", points: square });
    assert.equal(polygon.segments, 4);
    near(polygon.point(0.25), 0, 1, "corner 1");
    near(polygon.point(0.875), 0.5, -0.5, "closing edge");
    near(polygon.point(-0.75), 0, 1, "wrapped");
  });

  test("evaluates the closed uniform cubic B-spline of its controls", () => {
    const spline: IAutoMovieParameterizeSweepSection.IResult =
      parameterizeSweepSection({ type: "bspline", points: square });
    assert.equal(spline.segments, 4);
    // At a knot the curve is (P[i-1] + 4 P[i] + P[i+1]) / 6.
    near(spline.point(0), 4 / 6, 0, "knot 0");
    near(spline.point(0.25), 0, 4 / 6, "knot 1");
    // Mid-span weights 1/48, 23/48, 23/48, 1/48 on P3 = (0, -1),
    // P0 = (1, 0), P1 = (0, 1), P2 = (-1, 0) give (22/48, 22/48).
    near(spline.point(0.125), 22 / 48, 22 / 48, "mid-span");
  });

  test("evaluates closed cubic Bezier segments from anchor-handle triples", () => {
    const points: IAutoMovieSweepSection.IPoint[] = [
      { x: 0, y: 0 },
      { x: 1, y: 2 },
      { x: 3, y: 2 },
      { x: 4, y: 0 },
      { x: 3, y: -2 },
      { x: 1, y: -2 },
    ];
    const bezier: IAutoMovieParameterizeSweepSection.IResult =
      parameterizeSweepSection({ type: "bezier", points });
    assert.equal(bezier.segments, 2);
    near(bezier.point(0), 0, 0, "first anchor");
    near(bezier.point(0.5), 4, 0, "second anchor");
    // (P0 + 3 P1 + 3 P2 + P3) / 8 at each segment's middle; the last
    // segment closes on the first anchor.
    near(bezier.point(0.25), 2, 1.5, "first middle");
    near(bezier.point(0.75), 2, -1.5, "closing middle");
  });

  test("refuses invalid half-axes, exponents and point counts", () => {
    for (const [section, message] of [
      [superellipse([1, 0, 1, 1], 2), /^Error: superellipse half-axes must be positive$/],
      [superellipse([1, 1, 1, 1], 0.5), /^Error: superellipse exponents must lie in \[1, 20\]$/],
      [superellipse([1, 1, 1, 1], 21), /^Error: superellipse exponents must lie in \[1, 20\]$/],
      [{ type: "polygon", points: square.slice(0, 2) }, /^Error: polygon section needs at least three points$/],
      [{ type: "bspline", points: square.slice(0, 2) }, /^Error: B-spline section needs at least three control points$/],
      [{ type: "bezier", points: square }, /^Error: Bezier section needs a positive multiple of three points$/],
    ] as const)
      assert.throws(() => parameterizeSweepSection(section), message);
  });
});
