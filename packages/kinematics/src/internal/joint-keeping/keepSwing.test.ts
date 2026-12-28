import { AutoMovieGeometryMath, AutoMovieGeometryRigRoomOperations } from "@automovie/geometry";
import type { IAutoMovieRigJointBall, IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { knotCurve } from "../least-work/knotCurve";
import { readKnot } from "../least-work/readKnot";
import { evaluateStagedCurve } from "../test/evaluateStagedCurve";
import { near } from "../test/trial/near";
import { keepSwing } from "./keepSwing";
import { swingSize } from "./swingSize";

const freedom = { range: { least: -40, most: 40 }, rest: 0 };
const bounds = { x: freedom.range, y: freedom.range };
const ball: IAutoMovieRigJointBall = {
  type: "ball", axis: { x: 0, y: -1, z: 0 }, side: { x: 1, y: 0, z: 0 }, x: freedom, y: freedom, twist: freedom,
};
/** A border whose pole lies beside the axis, with a corner at each of three rows. */
const measured: IAutoMovieRigJointBall = {
  ...ball,
  border: {
    pole: { x: 0, y: -AutoMovieGeometryMath.cos(0.2), z: AutoMovieGeometryMath.sin(0.2) }, from: { x: 1, y: 0, z: 0 },
    rows: [{ at: 20, most: 45 }, { at: 140, most: 50 }, { at: 250, most: 35 }],
  },
};
const NEAR: number = 0.05;

/** A way through some values, at rest at each of them. */
const way = (...knots: readonly (readonly [second: number, value: number])[]): IAutoMovieStagedCurve =>
  knotCurve("scalar", knots.map(([second, value]) => ({ second, value: [value], rate: [0] })));
const read = (curve: IAutoMovieStagedCurve, second: number): number => evaluateStagedCurve(curve, second, 0)[0]!;
const keep = (of: IAutoMovieRigJointBall, curves: readonly [IAutoMovieStagedCurve, IAutoMovieStagedCurve], isRead = (_: number): boolean => false) =>
  keepSwing(of, bounds, curves, isRead, NEAR, 1e-6, 1e-4);

test.each([["the ellipses", ball], ["a measured border", measured]] as const)("two numbers that pass %s together rest at it and keep their direction", (_, of) => {
  const curves = [way([0, 0], [0.5, 38], [1, 0]), way([0, 0], [1, 38])] as const;
  const share = (x: number, y: number): number => AutoMovieGeometryRigRoomOperations.swingOf(of, bounds, x, y).share;
  assert.ok(share(38, 19) > 1.03);
  const kept = keep(of, curves);
  assert.ok(kept !== null);
  for (let step: number = 0; step <= 200; ++step) {
    const second: number = step / 200;
    const [x, y] = [read(kept[0], second), read(kept[1], second)];
    assert.ok(share(x, y) <= 1 + (3 * NEAR) / 35, `a share of ${share(x, y)} at ${second} s`);
    near(x * read(curves[1], second), y * read(curves[0], second), 80 * NEAR, `the direction at ${second} s`);
  }
  // Where the swing is far from the border nothing of both ways is another one.
  for (const second of [0, 0.1, 0.95, 1]) for (const slot of [0, 1] as const)
    near(read(kept[slot], second), read(curves[slot], second), 1e-9, `at ${second} s`);
  for (const curve of kept)
    for (let knot: number = 1; knot < curve.times.length - 1; ++knot) {
      const [before, after] = (["left", "right"] as const).map((side) => readKnot(curve, curve.times[knot]!, side).value[0]!);
      near(before!, after!, 1e-9, `no jump at ${curve.times[knot]} s`);
    }
});

test("a swing within its border stays bit for bit, and one that a wish asks for is left to the solve", (): void => {
  assert.equal(keep(ball, [way([0, 0], [0.5, 30], [1, 0]), way([0, 0], [1, 30])]), null);
  assert.equal(keep(ball, [way([0, 0], [0.5, 38], [1, 0]), way([0, 0], [1, 38])], () => true), null);
});

test("the swing towards an offset pole measures the far edge even before it reaches the pole", () => {
  const radians = AutoMovieGeometryMath.radians(12);
  const range = { least: -80, most: 80 };
  const cone: IAutoMovieRigJointBall = {
    ...ball, x: { range, rest: 0 }, y: { range, rest: 0 },
    border: {
      pole: { x: 0, y: -AutoMovieGeometryMath.cos(radians), z: AutoMovieGeometryMath.sin(radians) },
      from: ball.side, rows: [{ at: 0, most: 40 }],
    },
  };
  const limits = { x: range, y: range };
  for (const edge of [-52, 28]) {
    for (const distance of [1e-6, 6, 12, 24, 60]) {
      const x = Math.sign(edge) * distance;
      const { size, slope } = swingSize(cone, limits, x, 0);
      near(size, x / edge, 1e-9, "fraction of the way to the edge");
      near(slope.x, 1 / edge, 1e-9, "change per degree");
      near(slope.y, 0, 1e-9, "change across the swing");
    }
    const curves = [way([0, 0], [0.5, Math.sign(edge) * 60], [1, 0]), way([0, 0], [1, 0])] as const;
    const kept = keepSwing(cone, limits, curves, () => false, NEAR, 1e-6, 1e-4);
    assert.ok(kept);
    near(read(kept[0], 0.5), edge, NEAR, "the actual stop");
    near(readKnot(kept[0], 0.5, "left").rate[0]!, 0, 1e-8, "at rest");
    for (let i = 0; i <= 200; ++i) {
      const x = read(kept[0], i / 200);
      assert.ok(AutoMovieGeometryRigRoomOperations.swingOf(cone, limits, x, 0).share <= 1 + NEAR / 40);
    }
    assert.equal(keepSwing(cone, limits, curves, () => true, NEAR, 1e-6, 1e-4), null);
  }

  // Count swingOf evaluations (via border.rows getter) across offset-pole rays and a no-crossing cap:
  // certifying [bestLow, bestHigh] avoids redundant origin/high/edge reads and 41-step bisection.
  let swingReads = 0;
  const baseRows = cone.border!.rows;
  const trackedCone: IAutoMovieRigJointBall = {
    ...cone,
    border: {
      ...cone.border!,
      get rows() {
        ++swingReads;
        return baseRows;
      },
    },
  };
  for (const x of [6, -12, 60]) {
    swingReads = 0;
    const { size, slope } = swingSize(trackedCone, limits, x, 0);
    const edge = x > 0 ? 28 : -52;
    near(size, x / edge, 1e-9, `counted size at x=${x}`);
    near(slope.x, 1 / edge, 1e-9, `counted slope at x=${x}`);
    assert.ok(swingReads <= 16, `expected <= 16 swingOf reads on offset-pole ray x=${x}, got ${swingReads}`);
  }
});
