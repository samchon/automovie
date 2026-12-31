import type { IAutoMovieRigJointBall, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieGeometryVector3 } from "../../math/algebra/AutoMovieGeometryVector3";
import type { ISwingBounds } from "./ISwingBounds";
import type { ISwingShare } from "./ISwingShare";
import { borderAround } from "./borderAround";
import { holdSwing } from "./holdSwing";
import { swingAxis } from "./swingAxis";
import { swingOf } from "./swingOf";
import { widestSwing } from "./widestSwing";

const near = (actual: number, expected: number, tolerance: number = 1e-6): void =>
  assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} is not ${expected}`);

const freedom = { range: { least: -170, most: 170 }, rest: 0 };
const wide: ISwingBounds = { x: freedom.range, y: freedom.range };
/** A hitch whose axis hangs down. */
const hitch: IAutoMovieRigJointBall = { type: "ball", axis: { x: 0, y: -1, z: 0 }, side: { x: 1, y: 0, z: 0 }, x: freedom, y: freedom, twist: freedom };
const tilted = (degrees: number): IAutoMovieVector3 => ({ x: 0, y: -Math.cos((degrees * Math.PI) / 180), z: Math.sin((degrees * Math.PI) / 180) });
const bordered = (rows: readonly (readonly [at: number, most: number])[], pole: IAutoMovieVector3 = hitch.axis): IAutoMovieRigJointBall => ({
  ...hitch, border: { pole, from: { x: 1, y: 0, z: 0 }, rows: rows.map(([at, most]) => ({ at, most })) },
});
/** Three rows with a jump of the slope at each, around a pole beside the axis. */
const lamp: IAutoMovieRigJointBall = bordered([[20, 50], [140, 90], [250, 35]], tilted(12));

const SWINGS: readonly (readonly [number, number])[] = [[10, 0], [-25, 40], [3, -70], [0.001, 0.002], [-110, -60], [150, 80]];

describe("The way of a swing to its border", (): void => {
  test("without a measured border the share is 1 on the quarters of the ellipses and grows evenly from the middle", (): void => {
    const bounds: ISwingBounds = { x: { least: -20, most: 60 }, y: { least: -45, most: 30 } };
    for (const [x, y] of [[60, 0], [-20, 0], [0, 30], [0, -45], [36, 24], [-12, -36]] as const) {
      near(swingOf(hitch, bounds, x, y).share, 1);
      near(swingOf(hitch, bounds, x / 4, y / 4).share, 0.25);
    }
  });

  test("a side without room counts for nothing, so its own bound holds it alone", (): void => {
    const { share, slopes } = swingOf(hitch, { x: { least: 0, most: 40 }, y: { least: -30, most: 30 } }, -5, 15);
    near(share, 0.5);
    assert.equal(slopes[0]!.x, 0);
  });

  test("a cone around the axis counts the size of the swing alone", (): void => {
    for (const [x, y] of SWINGS) {
      const size: number = Math.hypot(x, y);
      if (size > 180) continue;
      const { share, angle, slopes, between } = swingOf(bordered([[0, 40]]), wide, x, y);
      near(share, size / 40);
      near(angle, size);
      near(slopes[0]!.x, x / size / 40);
      near(slopes[0]!.y, y / size / 40);
      assert.equal(between, null);
    }
  });

  test("each slope is the change of the share itself", (): void => {
    const STEP: number = 1e-4;
    const bounds: ISwingBounds = { x: { least: -20, most: 60 }, y: { least: -45, most: 30 } };
    for (const ball of [hitch, lamp])
      for (const [x, y] of [[10, 5], [-25, 40], [3, -70], [-110, -60], [2, 0.5]] as const) {
        const share = (dx: number, dy: number): number => swingOf(ball, bounds, x + dx, y + dy).share;
        const { slopes } = swingOf(ball, bounds, x, y);
        assert.equal(slopes.length, 1);
        near(slopes[0]!.x, (share(STEP, 0) - share(-STEP, 0)) / (2 * STEP));
        near(slopes[0]!.y, (share(0, STEP) - share(0, -STEP)) / (2 * STEP));
      }
  });

  test("at the pole there is no slope, and no value ever fails to be a number", (): void => {
    assert.deepEqual(swingOf(hitch, wide, 0, 0).slopes, []);
    assert.deepEqual(swingOf(bordered([[0, 40]]), wide, 0, 0), { share: 0, angle: 0, azimuth: 0, slopes: [], dent: false, between: null });
    for (const ball of [hitch, lamp])
      for (const [x, y] of [[0, 0], [180, 0], [0, -360], [1e6, -3e5], [1e-200, 0]] as const) {
        const { share, angle, azimuth, slopes } = swingOf(ball, wide, x, y);
        assert.ok([share, angle, azimuth, ...slopes.flatMap((slope) => [slope.x, slope.y]), ...holdSwing(ball, wide, x, y)].every(Number.isFinite), `${x} ${y}`);
      }
  });

  test("at a row both sides are told, and whether they meet at a dent", (): void => {
    // The axis is the pole, and the azimuth of 90 degrees is that of the swing `x` alone or its opposite.
    const at = (most: number): ISwingShare => {
      const ball: IAutoMovieRigJointBall = bordered([[0, 60], [90, most], [180, 60], [270, 60]]);
      const [one, other] = [swingOf(ball, wide, 30, 0), swingOf(ball, wide, -30, 0)];
      return Math.abs(one.azimuth - 90) < 1 ? one : other;
    };
    for (const [most, dent] of [[80, false], [40, true]] as const) {
      const share: ISwingShare = at(most);
      near(share.share, 30 / most);
      assert.equal(share.slopes.length, 2);
      assert.equal(share.dent, dent);
      near(share.between![0], 0);
      near(share.between![1], 180);
      near(share.slopes[0]!.x, share.slopes[1]!.x);
      near(share.slopes[0]!.y, -share.slopes[1]!.y);
      assert.ok(Math.abs(share.slopes[0]!.y) > 1e-4);
    }
  });
});

describe("What a border allows around a swing", (): void => {
  test("no swing in reach lies outside of the bounds, at the pole, beside it and opposite to it", (): void => {
    for (const [x, y] of [[0, 0], [12, 0], [-12, 0], [30, 40], [-70, 20], [100, -110], [165, 0]] as const)
      for (const reach of [0, 3, 25, 80]) {
        const room = borderAround(lamp, x, y, reach);
        assert.ok(room !== null);
        for (let degree: number = 0; degree < 360; degree += 10)
          for (const part of [0.3, 1]) {
            const [dx, dy] = [part * reach * Math.cos((degree * Math.PI) / 180), part * reach * Math.sin((degree * Math.PI) / 180)];
            const { share, angle } = swingOf(lamp, wide, x + dx, y + dy);
            assert.ok(angle >= room.angle.least - 1e-6 && angle <= room.angle.most + 1e-6, `${x} ${y} ${reach} ${degree}`);
            if (angle > 1e-6) assert.ok(angle / share >= room.most.least - 1e-6 && angle / share <= room.most.most + 1e-6, `${x} ${y} ${reach} ${degree}`);
          }
      }
  });

  test("around one swing alone both bounds are its own, and only a measured border has them", (): void => {
    const { share, angle } = swingOf(lamp, wide, 30, 40);
    const room = borderAround(lamp, 30, 40, 0)!;
    for (const bound of [room.angle.least, room.angle.most]) near(bound, angle);
    for (const bound of [room.most.least, room.most.most]) near(bound, angle / share);
    assert.equal(borderAround(hitch, 30, 40, 0), null);
  });
});

describe("A swing that is held at its border", (): void => {
  test("one within the border keeps every bit", (): void => {
    for (const ball of [hitch, lamp]) assert.deepEqual(holdSwing(ball, wide, 1 / 3, -2 / 7), [1 / 3, -2 / 7]);
  });

  test("one beyond it ends on it at the same azimuth around the pole", (): void => {
    const bounds: ISwingBounds = { x: { least: -20, most: 60 }, y: { least: -45, most: 30 } };
    for (const [x, y] of [[-25, 90], [3, -70], [-110, -60], [120, 80]] as const) {
      const [a, b] = holdSwing(hitch, bounds, x, y);
      near(swingOf(hitch, bounds, a, b).share, 1);
      near(a * y, b * x);

      const [c, d] = holdSwing(lamp, wide, x, y);
      const [before, after] = [swingOf(lamp, wide, x, y), swingOf(lamp, wide, c, d)];
      near(after.share, 1);
      near(after.azimuth, before.azimuth);
    }
  });

  test("no swing on the border is wider than the bound", (): void => {
    for (const ball of [lamp, bordered([[0, 25]], tilted(40)), hitch]) {
      const bounds: ISwingBounds = { x: { least: -80, most: 90 }, y: { least: -70, most: 60 } };
      const most: number = widestSwing(ball, bounds);
      for (let degree: number = 0; degree < 360; degree += 15) {
        const [x, y] = holdSwing(ball, bounds, 170 * Math.cos((degree * Math.PI) / 180), 170 * Math.sin((degree * Math.PI) / 180));
        // Beyond its bounds alone a swing is held by them and not by the border.
        if (x < -80 || x > 90 || y < -70 || y > 60) continue;
        assert.ok(Math.hypot(x, y) <= most + 1e-6);
      }
    }
  });

  test("the axis turns as the change of its direction says", (): void => {
    const STEP: number = 1e-4;
    for (const [x, y] of [[0, 0], [3, 4], [5.7, 0.4], [-100, 60]] as const) {
      const { direction, byX, byY } = swingAxis(hitch, x, y);
      near(AutoMovieGeometryVector3.length(direction), 1);
      const read = (dx: number, dy: number): IAutoMovieVector3 => swingAxis(hitch, x + dx, y + dy).direction;
      const radians: number = (2 * STEP * Math.PI) / 180;
      near(AutoMovieGeometryVector3.distance(byX, AutoMovieGeometryVector3.scale(AutoMovieGeometryVector3.subtract(read(STEP, 0), read(-STEP, 0)), 1 / radians)), 0);
      near(AutoMovieGeometryVector3.distance(byY, AutoMovieGeometryVector3.scale(AutoMovieGeometryVector3.subtract(read(0, STEP), read(0, -STEP)), 1 / radians)), 0);
    }
  });
});
