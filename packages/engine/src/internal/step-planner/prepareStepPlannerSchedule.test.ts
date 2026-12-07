import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieFootfallPattern,
  IAutoMovieStepPlanner,
} from "@automovie/interface";

import { prepareStepPlannerSchedule } from "./prepareStepPlannerSchedule";

const limb = (
  bone: string,
  left: number,
  phase: number,
  duty: number = 0.5,
): IAutoMovieFootfallPattern["limbs"][number] => ({
  bone,
  chain: ["hips", bone],
  offset: { forward: 0, left },
  phase,
  duty,
  stride: [
    { speed: 0, length: 0.4 },
    { speed: 2, length: 0.8 },
  ],
  reach: { root: "hips", middle: "leftUpperLeg", tip: bone },
  floorPoints: [{ bone, localPoint: { x: 0, y: 0, z: 0 } }],
});

const pattern = (minimumSupports: number = 1, duty: number = 0.5): IAutoMovieFootfallPattern => ({
  id: "biped",
  minimumSupports,
  limbs: [limb("leftFoot", 0.1, 0, duty), limb("rightFoot", -0.1, 0.5, duty)],
});

const baseInput = (overrides: Partial<IAutoMovieStepPlanner.IInput> = {}): IAutoMovieStepPlanner.IInput => ({
  pattern: pattern(),
  start: 0,
  end: 1.5,
  rate: 4,
  duration: 0.25,
  overlap: 0,
  alternationWindow: 1,
  threshold: 0.1,
  maximumStride: 0.5,
  yawLever: 0.2,
  pitchLever: 0.1,
  height: 0.08,
  peakPitch: 0.15,
  margin: 0.05,
  reservationMargin: 0.05,
  reservations: [],
  heading: (): number => 0,
  desired: (t: number): Record<string, IAutoMovieStepPlanner.IPlacement> => ({
    leftFoot: { point: [t, 0.1], clearance: 0, yaw: 0, pitch: 0 },
    rightFoot: { point: [t, -0.1], clearance: 0, yaw: 0, pitch: 0 },
  }),
  ...overrides,
});

describe("prepareStepPlannerSchedule", (): void => {
  test("alternates biped swings, clamps stride reach to the active limit, and detaches initial placements", (): void => {
    const liveLeft: [number, number] = [0, 0.1];
    const built = prepareStepPlannerSchedule(
      baseInput({
        maximumStride: 0.2,
        desired: (t: number): Record<string, IAutoMovieStepPlanner.IPlacement> => ({
          leftFoot: { point: t === 0 ? liveLeft : [2 * t, 0.1], clearance: 0, yaw: 0, pitch: 0 },
          rightFoot: { point: [2 * t, -0.1], clearance: 0, yaw: 0, pitch: 0 },
        }),
      }),
    );
    liveLeft[0] = 99;
    assert.deepEqual(built.initial[0]!.point, [0, 0.1]);
    assert.deepEqual(built.bones, ["leftFoot", "rightFoot"]);
    assert.equal(built.height, 0.08);
    assert.equal(built.peakPitch, 0.15);

    assert.ok(built.schedule.length >= 2);
    const first = built.schedule[0]!;
    const second = built.schedule[1]!;
    assert.equal(first.kind, "swing");
    assert.equal(first.bone, "leftFoot");
    assert.equal(second.bone, "rightFoot");
    const firstReach: number = Math.hypot(
      first.to.point[0] - first.from.point[0],
      first.to.point[1] - first.from.point[1],
    );
    assert.ok(Math.abs(firstReach - 0.2) <= 1e-12, `clamped reach ${firstReach}`);
  });

  test("inserts sorted reservations and respects reservation margins before scheduling swings", (): void => {
    const built = prepareStepPlannerSchedule(
      baseInput({
        reservations: [{ bone: "rightFoot", start: 0.25, end: 0.5 }],
        margin: 0.1,
        reservationMargin: 0.25,
      }),
    );
    const reserved = built.schedule.find((step): boolean => step.kind === "reserved")!;
    assert.equal(reserved.bone, "rightFoot");
    assert.equal(reserved.start, 0.25);
    assert.equal(reserved.end, 0.5);
    assert.deepEqual(reserved.to.point, [0.5, -0.1]);
    for (const step of built.schedule) {
      if (step.kind === "swing") {
        assert.ok(step.end + 0.1 <= 0.25 || step.start >= 0.75 - 1e-12);
      }
    }
  });

  test("refuses invalid budgets, duplicate or malformed limbs, and overlapping reservations", (): void => {
    assert.throws(
      (): unknown => prepareStepPlannerSchedule(baseInput({ end: -1 })),
      /Invalid step planner interval, budget or support pattern/,
    );
    assert.throws(
      (): unknown => prepareStepPlannerSchedule(baseInput({ pattern: pattern(2) })),
      /Invalid step planner interval, budget or support pattern/,
    );
    assert.throws(
      (): unknown =>
        prepareStepPlannerSchedule(
          baseInput({
            pattern: {
              id: "bad",
              minimumSupports: 0,
              limbs: [{ ...limb("leftFoot", 0.1, 0), chain: ["hips", "wrongTip"] }],
            },
          }),
        ),
      /Invalid footfall limb leftFoot/,
    );
    assert.throws(
      (): unknown =>
        prepareStepPlannerSchedule(
          baseInput({
            reservations: [
              { bone: "leftFoot", start: 0.2, end: 0.6 },
              { bone: "leftFoot", start: 0.5, end: 0.8 },
            ],
          }),
        ),
      /Invalid or overlapping support reservation/,
    );
  });
});
