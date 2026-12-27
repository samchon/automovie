import { AutoMovieGeometryMath } from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { ILine } from "./ILine";
import type { IRouteSpot } from "./IRouteSpot";
import { walkLines } from "./walkLines";

const ORIGIN: IRouteSpot = { ground: 0, x: 0, y: 0, z: 0, angle: 0, slope: 0 };

const line = (
  from: number,
  to: number,
  coefficients: readonly [number, number, number, number],
): ILine => ({
  from,
  to,
  coefficients: Float64Array.of(...coefficients),
});

describe("walkLines exact straight fast path and curved arc accuracy", (): void => {
  test("straight segments integrate heading in closed form across headings and slopes", (): void => {
    for (const angle of [0, 0.7, -1.9, Math.PI]) {
      const length: number = 12;
      const start: IRouteSpot = { ...ORIGIN, x: 2, y: 1, z: -3, angle };
      const spots: readonly IRouteSpot[] = walkLines(
        start,
        [line(0, length, [0, 0, 0, 0])],
        [line(0, length, [0.1, 0.02, 0, 0])],
        1e-4,
      );
      assert.equal(spots.length, 2);
      const end: IRouteSpot = spots[1]!;
      assert.equal(end.ground, length);
      assert.equal(end.angle, angle);
      assert.ok(Object.is(end.x, start.x + length * AutoMovieGeometryMath.sin(angle)));
      assert.ok(Object.is(end.z, start.z + length * AutoMovieGeometryMath.cos(angle)));
      assert.ok(Math.abs(end.y - (start.y + length * (0.1 + 0.01 * length))) <= 1e-12);
      assert.ok(Math.abs(end.slope - (0.1 + 0.02 * length)) <= 1e-12);
    }
  });

  test("constant curvature arcs match the analytic circle for both turn signs", (): void => {
    for (const kappa of [0.25, -0.4]) {
      for (const angle0 of [0, 0.65]) {
        const length: number = 3.5;
        const start: IRouteSpot = { ...ORIGIN, x: 1.5, z: -2.25, angle: angle0 };
        const spots: readonly IRouteSpot[] = walkLines(
          start,
          [line(0, length, [kappa, 0, 0, 0])],
          [line(0, length, [0, 0, 0, 0])],
          1e-5,
        );
        assert.ok(spots.length > 2);
        const end: IRouteSpot = spots.at(-1)!;
        const angle1: number = angle0 + kappa * length;
        const expectedX: number =
          start.x + (AutoMovieGeometryMath.cos(angle0) - AutoMovieGeometryMath.cos(angle1)) / kappa;
        const expectedZ: number =
          start.z + (AutoMovieGeometryMath.sin(angle1) - AutoMovieGeometryMath.sin(angle0)) / kappa;
        assert.ok(Math.abs(end.angle - angle1) <= 1e-12);
        assert.ok(Math.abs(end.x - expectedX) <= 1e-11, `x miss ${end.x - expectedX}`);
        assert.ok(Math.abs(end.z - expectedZ) <= 1e-11, `z miss ${end.z - expectedZ}`);
      }
    }
  });

  test("mixed straight and curved stretches emit one spot per straight stretch and subdivide only curves", (): void => {
    const spots: readonly IRouteSpot[] = walkLines(
      ORIGIN,
      [
        line(0, 5, [0, 0, 0, 0]),
        line(5, 8, [0.3, 0, 0, 0]),
        line(8, 14, [0, 0, 0, 0]),
      ],
      [line(0, 14, [0, 0, 0, 0])],
      1e-4,
    );
    assert.equal(spots[1]!.ground, 5);
    assert.equal(spots[1]!.x, 0);
    assert.equal(spots[1]!.z, 5);
    const beforeFinalStraight: IRouteSpot = spots.at(-2)!;
    const finalSpot: IRouteSpot = spots.at(-1)!;
    assert.equal(beforeFinalStraight.ground, 8);
    assert.equal(finalSpot.ground, 14);
    assert.ok(
      Math.abs(finalSpot.x - (beforeFinalStraight.x + 6 * AutoMovieGeometryMath.sin(beforeFinalStraight.angle))) <= 1e-12,
    );
    assert.ok(
      Math.abs(finalSpot.z - (beforeFinalStraight.z + 6 * AutoMovieGeometryMath.cos(beforeFinalStraight.angle))) <= 1e-12,
    );
  });
});
