import type {
  IAutoMovieMotionHumanBalanceWindow,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { nclose } from "../../../../../test/src/features/internal/nclose";
import { prepareHumanPostureCorrection } from "../../internal/walking-terrain/posture-correction/prepareHumanPostureCorrection";

describe("prepareHumanPostureCorrection", () => {
  test("adds the fitted delta to each independently sampled posture", () => {
    const ROUNDING: number = 1e-9;

    const REQUIREMENT: Parameters<typeof prepareHumanPostureCorrection>[4] = {
      root: 5e-4,
      angle: 0.01,
      step: 1 / 30,
    };

    const WINDOW: IAutoMovieMotionHumanBalanceWindow = {
      by: "hips",
      weight: 1,
      start: 1,
      end: 3,
      ramp: { in: 0.5, out: 0.5 },
      phase: { start: 1.8, end: 2.4 },
    };

    const STILL: IAutoMovieMotionHumanPosture = {
      root: { x: 0, y: 0.9, z: 0 },
      yaw: 0,
      pitch: 0,
      roll: 0,
      joints: {},
      limbs: {},
    };


    const read: ReturnType<typeof prepareHumanPostureCorrection> =
      prepareHumanPostureCorrection(
        (): IAutoMovieMotionHumanPosture => STILL,
        WINDOW,
        [],
        (
          posture: IAutoMovieMotionHumanPosture,
        ): IAutoMovieMotionHumanPosture => ({
          ...posture,
          root: { ...posture.root, y: posture.root.y + 0.05 },
          yaw: posture.yaw + 2,
          joints: { ...posture.joints, spine: [5, 0, 0] },
        }),
        REQUIREMENT,
      );
    const moving: IAutoMovieMotionHumanPosture = {
      ...STILL,
      root: { x: 7, y: 0.9, z: 0 },
      yaw: 30,
      joints: { spine: [10, 1, 0] },
    };
    assert.ok(
      Array.from(
        { length: 21 },
        (_: unknown, i: number): number => 1 + i / 10,
      ).every((t: number): boolean => {
        const p: IAutoMovieMotionHumanPosture = read(moving, t);
        return (
          nclose(p.root.x, 7, ROUNDING) &&
          nclose(p.root.y, 0.95, ROUNDING) &&
          nclose(p.yaw, 32, ROUNDING) &&
          nclose(p.joints.spine![0], 15, ROUNDING) &&
          nclose(p.joints.spine![1], 1, ROUNDING) &&
          nclose(p.joints.spine![2], 0, ROUNDING)
        );
      }),
      "the change is added to the posture read",
    );
  });

  test("interpolates forced corrections within the error bounds", () => {
    const ROUNDING: number = 1e-9;

    const REQUIREMENT: Parameters<typeof prepareHumanPostureCorrection>[4] = {
      root: 5e-4,
      angle: 0.01,
      step: 1 / 30,
    };

    const window: IAutoMovieMotionHumanBalanceWindow = {
      by: "hips",
      weight: 1,
      start: 1,
      end: 3,
      ramp: { in: 0.5, out: 0.5 },
    };

    const still: IAutoMovieMotionHumanPosture = {
      root: { x: 0, y: 0.9, z: 0 },
      yaw: 0,
      pitch: 0,
      roll: 0,
      joints: { neck: [3, 0, 0] },
      limbs: {},
    };
    const read: ReturnType<typeof prepareHumanPostureCorrection> =
      prepareHumanPostureCorrection(
        (): IAutoMovieMotionHumanPosture => still,
        window,
        [2.2],
        (
          posture: IAutoMovieMotionHumanPosture,
        ): IAutoMovieMotionHumanPosture => ({
          ...posture,
          root: { ...posture.root, x: posture.root.x + 0.1 },
          joints: { ...posture.joints, spine: [5, 0, 0], neck: [3, 0, 0] },
        }),
        REQUIREMENT,
      );
    const grid: number[] = Array.from(
      { length: 241 },
      (_: unknown, i: number): number => 1 + i / 120,
    );

    assert.ok(
      grid.every((t: number): boolean => {
        const p: IAutoMovieMotionHumanPosture = read(still, t);
        return (
          nclose(p.root.x, 0.1, ROUNDING) &&
          nclose(p.joints.spine![0], 5, ROUNDING) &&
          p.joints.neck![0] === 3
        );
      }),
      "a constant correction throughout",
    );

    assert.ok(
      read(still, 0.5) === still && read(still, 3.5) === still,
      "outside the window",
    );

    assert.ok(
      read(still, 2).joints.neck === still.joints.neck,
      "an unchanged joint is not written",
    );

    function shift(t: number): number {
      return 0.1 * Math.sin((Math.PI * (t - 1)) / 2) ** 2;
    }
    const solved: number[] = [];
    const smooth: ReturnType<typeof prepareHumanPostureCorrection> =
      prepareHumanPostureCorrection(
        (): IAutoMovieMotionHumanPosture => still,
        window,
        [2.2],
        (
          posture: IAutoMovieMotionHumanPosture,
          t: number,
        ): IAutoMovieMotionHumanPosture => {
          solved.push(t);
          return { ...posture, root: { ...posture.root, x: shift(t) } };
        },
        REQUIREMENT,
      );
    assert.ok(
      [1.5, 2.2, 2.5].every((t: number): boolean =>
        nclose(smooth(still, t).root.x, shift(t), ROUNDING),
      ),
      "exact at the forced knots",
    );
    assert.ok(
      grid.every(
        (t: number): boolean =>
          Math.abs(smooth(still, t).root.x - shift(t)) <= REQUIREMENT.root,
      ),
      "within the requirement between them",
    );
    assert.ok(
      solved.length < grid.length,
      "solved at fewer seconds than the grid",
    );
  });
});
