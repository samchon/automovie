import { AutoMovieGeometryMath, AutoMovieGeometryQuaternion, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { solveAxisAngles } from "./solveAxisAngles";
import { turnAbout } from "./turnAbout";

describe("The angles of a joint for a wanted attitude", (): void => {
  let state: number = 97;
  const draw = (): number => {
    state = (state * 16807) % 2147483647;
    return state / 2147483647;
  };
  const direction = (): IAutoMovieVector3 => AutoMovieGeometryVector3.normalize(AutoMovieGeometryVector3.create(draw() - 0.5, draw() - 0.5, draw() - 0.5));
  const between = (one: IAutoMovieVector3, other: IAutoMovieVector3): number => AutoMovieGeometryMath.atan2(AutoMovieGeometryVector3.length(AutoMovieGeometryVector3.cross(one, other)), AutoMovieGeometryVector3.dot(one, other));

  /**
   * The least remaining turn, by the sides of a triangle on a sphere: turns about an axis
   * leave the angle to it as it is, so the last axis can only lie at some angles from the
   * first one.
   */
  const law = (wanted: IAutoMovieQuaternion, axes: readonly IAutoMovieVector3[]): number => {
    const [first, middle] = axes as readonly [IAutoMovieVector3, IAutoMovieVector3];
    if (axes.length === 1) return 2 * AutoMovieGeometryMath.acos(Math.min(1, AutoMovieGeometryMath.hypot(wanted.w, AutoMovieGeometryVector3.dot(wanted, first))));
    const last: IAutoMovieVector3 = axes.at(-1)!;
    const asked: number = between(first, AutoMovieGeometryQuaternion.rotateVector(wanted, last));
    if (axes.length === 2) return Math.abs(asked - between(first, last));
    const [one, other] = [between(first, middle), between(middle, last)];
    return Math.max(0, Math.abs(one - other) - asked, asked - Math.min(one + other, 2 * Math.PI - one - other));
  };

  test("no attitude of one to three axes in any position is nearer, by the triangle on a sphere", (): void => {
    for (let run: number = 0; run < 400; ++run) {
      const axes: IAutoMovieVector3[] = Array.from({ length: 1 + (run % 3) }, direction);
      // Some joints have two axes in one line.
      if (run % 7 === 0 && axes.length > 1) axes[axes.length - 1] = axes[0]!;
      const wanted: IAutoMovieQuaternion = turnAbout(direction(), 2 * Math.PI * draw());
      const solutions = solveAxisAngles(wanted, axes, axes.map(() => 0));
      assert.ok(solutions.length === 1 || (axes.length === 3 && solutions.length === 2));
      for (const { angles } of solutions) {
        const reached: IAutoMovieQuaternion = angles.map((angle, index) => turnAbout(axes[index]!, angle)).reduce(AutoMovieGeometryQuaternion.multiply);
        assert.ok(Math.abs(AutoMovieGeometryQuaternion.angle(reached, wanted) - law(wanted, axes)) < 1e-6);
      }
    }
  });

  test("three axes that are square reach every attitude in two ways", (): void => {
    const axes: readonly IAutoMovieVector3[] = [AutoMovieGeometryVector3.create(1, 0, 0), AutoMovieGeometryVector3.create(0, 1, 0), AutoMovieGeometryVector3.create(0, 0, 1)];
    for (let run: number = 0; run < 100; ++run) {
      const wanted: IAutoMovieQuaternion = turnAbout(direction(), 2 * Math.PI * draw());
      const solutions = solveAxisAngles(wanted, axes, [0, 0, 0]);
      assert.equal(solutions.length, 2);
      for (const { angles } of solutions)
        assert.ok(AutoMovieGeometryQuaternion.angle(angles.map((angle, index) => turnAbout(axes[index]!, angle)).reduce(AutoMovieGeometryQuaternion.multiply), wanted) < 1e-6);
    }
  });

  test("what the attitude leaves open keeps its value", (): void => {
    // With the middle axis at a right angle the outer two turn about one line.
    const axes: readonly IAutoMovieVector3[] = [AutoMovieGeometryVector3.create(1, 0, 0), AutoMovieGeometryVector3.create(0, 1, 0), AutoMovieGeometryVector3.create(0, 0, 1)];
    const wanted: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.multiply(turnAbout(axes[0]!, 0.7), turnAbout(axes[1]!, Math.PI / 2));
    for (const { angles, open } of solveAxisAngles(wanted, axes, [0, 0, 0.3])) {
      assert.ok(open[2] && angles[2] === 0.3);
      assert.ok(AutoMovieGeometryQuaternion.angle(angles.map((angle, index) => turnAbout(axes[index]!, angle)).reduce(AutoMovieGeometryQuaternion.multiply), wanted) < 1e-6);
    }
  });
});
