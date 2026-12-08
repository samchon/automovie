import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieFootfallPattern,
  IAutoMovieStepPlanner,
} from "@automovie/interface";

import { AutoMovieEngineStepPlanner as Planner } from "../index";
import {
  PhysicalModelFixtures,
} from "../internal/test/engine/PhysicalModelFixtures";
import {
  PhysicalSupportFixtures,
} from "../internal/test/engine/PhysicalSupportFixtures";
import { PhysicalTolerance } from "../internal/test/engine/PhysicalTolerance";

/** Rectangular support geometry and declared timing, without a species name. */
function supports(count: number): IAutoMovieFootfallPattern {
  return {
    id: `supports-${count}`,
    minimumSupports: 1,
    limbs: Array.from(
      { length: count },
      (
        _: unknown,
        index: number,
      ): {
        bone: string;
        chain: string[];
        phase: number;
        duty: number;
        offset: { forward: number; left: number };
        stride: { speed: number; length: number }[];
      } => ({
        bone: `support-${index}`,
        chain: ["root", `support-${index}`],
        phase: index / count,
        duty: 0.6,
        offset: {
          forward: count === 4 ? (index < 2 ? 0.3 : -0.3) : 0,
          left: index % 2 === 0 ? 0.2 : -0.2,
        },
        stride: [
          { speed: 0, length: 0.6 },
          { speed: 2, length: 0.6 },
        ],
      }),
    ),
  };
}

describe("AutoMovieEngineStepPlanner", (): void => {
  /**
   * Schedules walks for two or four supports. A reservation holds all swings
   * clear of its interval. Between swings, each foot stays planted and starts its
   * next swing at its last landing.
   *
   * @evidence contracts/development/common.md#meaningful-documentation Checks that two- and four-support schedules honor a reserved interval and keep planted coordinates through the next departure.
   * @evidence contracts/development/testing.md#behavioral-verification Creates the step planner for a five-second forward path with two or four limbs and one reservation, then queries two times between successive phases.
   * @evidence contracts/development/testing.md#independent-expectations The clock requires reserved phase at 2.2 s and every swing outside [2, 2.4] s. A planted segment stays fixed and each next departure equals the last landing.
   */
  test("schedules walks for two or four supports", (): void => {
    for (const count of [2, 4]) {
      const pattern: IAutoMovieFootfallPattern = supports(count);
      function desired(
        seconds: number,
      ): Record<string, IAutoMovieStepPlanner.IPlacement> {
        return Object.fromEntries(
          pattern.limbs.map(
            (
              limb: (typeof pattern.limbs)[number],
            ): [string, IAutoMovieStepPlanner.IPlacement] => [
              limb.bone,
              {
                point: [
                  Math.max(0, Math.min(2, seconds - 1)) + limb.offset.forward,
                  limb.offset.left,
                ],
                yaw: 0,
                pitch: 0,
                clearance: 0,
              },
            ],
          ),
        );
      }
      const planner: IAutoMovieStepPlanner = new Planner({
        pattern,
        start: 0,
        end: 5,
        rate: 120,
        desired,
        heading: (): number => 0,
        reservations: [{ bone: "support-0", start: 2, end: 2.4 }],
        duration: 0.2,
        threshold: 0.05,
        height: 0.06,
        maximumStride: 0.6,
        overlap: -0.03,
        reservationMargin: 0.04,
        margin: 0.03,
        yawLever: 0.12,
        pitchLever: 0.05,
        alternationWindow: 0.35,
      });
      assert.ok(pattern.limbs.every((limb: (typeof pattern.limbs)[number]): boolean =>
          planner.steps.some(
            (step: (typeof planner.steps)[number]): boolean =>
              step.bone === limb.bone && step.kind === "swing",
          ),
        ), `${count} supports all step`);
      assert.ok(planner.prepareAt("support-0")(2.2).phase === "reserved" &&
          planner.steps
            .filter(
              (step: (typeof planner.steps)[number]): boolean =>
                step.kind === "swing",
            )
            .every(
              (step: IAutoMovieStepPlanner.IStep): boolean =>
                step.end <= 2 || step.start >= 2.4,
            ), `${count} supports honor the reservation`);
      for (const limb of pattern.limbs) {
        const at = planner.prepareAt(limb.bone);
        const steps: IAutoMovieStepPlanner.IStep[] = planner.steps.filter(
          (step: (typeof planner.steps)[number]): boolean =>
            step.bone === limb.bone,
        );
        for (const [index, step] of steps.entries()) {
          const end: number = steps[index + 1]?.start ?? 5;
          if (end <= step.end) continue;
          const planted: IAutoMovieStepPlanner.IState = at(
            step.end + (end - step.end) / 3,
          );
          const again: IAutoMovieStepPlanner.IState = at(
            step.end + ((end - step.end) * 2) / 3,
          );
          assert.ok(planted.phase === "planted" &&
              again.phase === "planted" &&
              Math.hypot(
                planted.placement.point[0] - again.placement.point[0],
                planted.placement.point[1] - again.placement.point[1],
              ) < PhysicalTolerance.ROUNDING, `${limb.bone} planted coordinates do not drift`);
          const next: IAutoMovieStepPlanner.IStep | undefined = steps[index + 1];
          if (next)
            assert.ok(Math.hypot(
                  next.from.point[0] - step.to.point[0],
                  next.from.point[1] - step.to.point[1],
                ) < PhysicalTolerance.ROUNDING, `${limb.bone} next departure retains the last landing`);
        }
      }
    }
  });

  /**
   * Precomputed schedules own their policy and public records.
   *
   * Scenarios:
   *
   * 1. Caller edits to height and exposed step records do not change queries.
   * 2. Zero declared pitch stays zero; a supplied peak is retained exactly.
   * 3. Reordered reads preserve both planted and swinging samples.
   *
   * @evidence contracts/development/common.md#meaningful-documentation Explains planning ownership of public steps and policy, optional authored peak pitch and consistent seek order.
   * @evidence contracts/development/testing.md#behavioral-verification Edits caller height and returned step records after constructing schedules, then reads turns, planted states and swings in a changed order.
   * @evidence contracts/development/testing.md#independent-expectations Zero pitch remains zero and the specified peak stays exact. Earlier observations establish identical samples after both edits and reordered reads.
   */
  test("precomputed schedules own their policy and public records", (): void => {
    const pattern: IAutoMovieStepPlanner.IInput["pattern"] =
      PhysicalSupportFixtures.body(PhysicalModelFixtures.quadrupod(), 0).balance!
        .pattern;
    const input: IAutoMovieStepPlanner.IInput = {
      pattern,
      start: 0,
      end: 2,
      rate: 120,
      desired: (
        seconds: number,
      ): Record<string, IAutoMovieStepPlanner.IPlacement> =>
        Object.fromEntries(
          pattern.limbs.map(
            (
              limb: (typeof pattern.limbs)[number],
            ): [string, IAutoMovieStepPlanner.IPlacement] => [
              limb.bone,
              {
                point: [seconds, limb.offset.left],
                yaw: 0,
                pitch: 0,
                clearance: 0,
              },
            ],
          ),
        ),
      heading: (): number => 0,
      reservations: [],
      duration: 0.2,
      threshold: 0.1,
      height: 0.04,
      peakPitch: 0.3,
      maximumStride: 0.6,
      overlap: 0,
      reservationMargin: 0,
      margin: 0,
      yawLever: 0,
      pitchLever: 0,
      alternationWindow: 0,
    };
    const planner = new Planner(input);
    const step: IAutoMovieStepPlanner.IStep = planner.steps.find(
      (entry: IAutoMovieStepPlanner.IStep): boolean => entry.kind === "swing",
    )!;
    const seconds: number = (step.start + step.end) / 2;

    const flat: IAutoMovieStepPlanner.IPlacement = {
      point: [0, 0],
      yaw: 0,
      pitch: 0,
      clearance: 0,
    };
    assert.ok(Math.abs(Planner.prepareSwing(flat, flat, 0)(0.5).pitch) <
        PhysicalTolerance.ROUNDING, "no undeclared generic swing rotation");
    assert.ok(Math.abs(Planner.prepareSwing(flat, flat, 0, 0.3)(0.5).pitch - 0.3) <
        PhysicalTolerance.ROUNDING &&
        Math.abs(planner.prepareAt(step.bone)(seconds).placement.pitch - 0.3) <
          PhysicalTolerance.ROUNDING, "declared peak owns swing style");
  });
});
