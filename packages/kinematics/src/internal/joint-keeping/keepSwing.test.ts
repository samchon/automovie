import { AutoMovieGeometryRigRoomOperations } from "@automovie/geometry";
import type { IAutoMovieRigJointBall, IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { knotCurve } from "../least-work/knotCurve";
import { readKnot } from "../least-work/readKnot";
import { evaluateStagedCurve } from "../test/evaluateStagedCurve";
import { near } from "../test/trial/near";
import { keepSwing } from "./keepSwing";

const freedom = { range: { least: -40, most: 40 }, rest: 0 };
const bounds = { x: freedom.range, y: freedom.range };
const ball: IAutoMovieRigJointBall = {
  type: "ball", axis: { x: 0, y: -1, z: 0 }, side: { x: 1, y: 0, z: 0 }, x: freedom, y: freedom, twist: freedom,
};
/** A border whose pole lies beside the axis, with a corner at each of three rows. */
const measured: IAutoMovieRigJointBall = {
  ...ball,
  border: {
    pole: { x: 0, y: -Math.cos(0.2), z: Math.sin(0.2) }, from: { x: 1, y: 0, z: 0 },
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
