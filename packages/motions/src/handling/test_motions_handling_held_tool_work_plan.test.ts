import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineRigidTransform,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedDrive,
  IAutoMovieMotionHumanProp,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanHeldTool,
  AutoMovieMotionHumanRefusal,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { captureRefusal } from "../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { testAffordance } from "../../../../tooling/test-runner/src/support/motions/testAffordance";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";
import { HeldToolPlan } from "../../../../tooling/test-runner/src/support/motions/handling/HeldToolPlan";

type IHeldEntry = HeldToolPlan.IHeldEntry;
const {
  IDENTITY, ZERO, expectEvents, expectGrip, heldEntry, prepareToolPoint, sameTimes,
} = HeldToolPlan;

/**
 * The held clamp's slider follows the tool cycle and keeps its grip.
 *
 * Scenarios:
 * 1. An approach brings the clamp into place before the digit starts its
 *    drive. The squeeze, dwell and return share the drive's key times.
 * 2. The cycle can start in the entry pose and release at full travel with
 *    zero dwell. The same hand retains the clamp.
 * 3. The display keeps the working pose while the clamp is actuated.
 * 4. An instantaneous placement, zero squeeze, a site with no drive and a
 *    working pose beyond arm reach with no recourse each refuse.
 *
 * @evidence contracts/development/testing.md#behavioral-verification Prepare both branches of the public clamp template and read the displayed holding hand.
 * @evidence contracts/development/testing.md#independent-expectations Verify the authored placement and drive clocks, expected retained position, zero-dwell boundary and refusal axes.
 * @evidence contracts/development/common.md#meaningful-documentation Covers clamp placement with a retained grip, digit drive stages and refusals.
 */
export async function test_motions_handling_held_tool_work_plan(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const { posture, wrist }: IHeldEntry = heldEntry(body);
  const clamp: IAutoMovieMotionHumanProp = {
    subject: "clamp",
    frame: wrist,
    points: {},
    affordances: [
      testAffordance("slide", "slider", ZERO, IDENTITY, { travel: 0.003 }),
      testAffordance("pad", "button", { x: 0.04, y: 0, z: 0 }, IDENTITY, {
        rides: "slide",
      }),
      testAffordance("handle", "handle", ZERO),
    ],
  };
  const params: AutoMovieMotionHumanHeldTool.IWorkHeld = {
    tool: clamp.subject,
    side: "right",
    by: { digit: "index", site: "pad" },
    squeeze: 0.25,
    dwell: 0.125,
    release: 0.25,
  };
  const context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanHeldTool.IWorkHeld> =
    motionActionContext(body, params, {
      posture,
      props: [clamp],
      holds: { right: clamp.subject },
    });
  const pose: IAutoMovieRigidTransform = {
    position: { x: 0.008, y: 0, z: 0 },
    rotation: IDENTITY,
  };
  const position: AutoMovieMotionHumanHeldTool.IWorkPosition = {
    frame: { type: "world", transform: wrist },
    pose,
    seconds: 0.25,
    recourse: [],
    upright: "end",
  };
  const placed: typeof context = {
    ...context,
    params: { ...params, position },
  };
  const positioned: IAutoMovieMotionHumanPrepared =
    AutoMovieMotionHumanHeldTool.workHeld(placed);
  expectEvents(positioned, [
    ["squeeze", 0.25],
    ["actuated", 0.5],
    ["release", 0.625],
  ]);
  TestValidator.equals(
    "actuation is decisive",
    positioned.decisive,
    "actuated",
  );
  TestValidator.predicate(
    "the move keys the holding arm at squeeze",
    positioned.tracks.some(
      (track) =>
        track.type === "limb" &&
        track.limb === "rightArm" &&
        track.position.times.some((time: number) => nclose(time, 0.25, 1e-9)),
    ),
  );
  TestValidator.predicate(
    "the index finger is keyed from squeeze through return",
    positioned.tracks.some(
      (track) =>
        track.type === "joint" &&
        track.bone === "rightIndexProximal" &&
        nclose(track.start, 0.25, 1e-9) &&
        nclose(track.end, 0.875, 1e-9),
    ),
  );
  expectDrive(positioned, clamp.subject, [0.25, 0.5, 0.625, 0.875]);
  expectGrip(positioned, "workHeld", clamp.subject);
  const toolAt: (t: number) => IAutoMovieVector3 =
    prepareToolPoint(placed, positioned, wrist, clamp.frame.position);
  const working: IAutoMovieVector3 = AutoMovieEngineRigidTransform.preparePoint(wrist)(
    pose.position,
  );
  TestValidator.predicate(
    "the clamp reaches and keeps the working pose through the return",
    [0.625, 0.25, 0.875].every((time: number): boolean =>
      vclose(toolAt(time), working, AutoMovieEngineFilmTolerance.REFINEMENT),
    ),
  );

  const immediate: IAutoMovieMotionHumanPrepared = AutoMovieMotionHumanHeldTool.workHeld(
    {
      ...context,
      params: { ...params, dwell: 0 },
    },
  );
  expectEvents(immediate, [
    ["squeeze", 0],
    ["actuated", 0.25],
    ["release", 0.25],
  ]);
  expectDrive(immediate, clamp.subject, [0, 0.25, 0.5]);
  expectGrip(immediate, "workHeld", clamp.subject);
  TestValidator.predicate(
    "the entry-pose cycle needs no limb track",
    immediate.tracks.every((track) => track.type !== "limb"),
  );

  TestValidator.equals(
    "an instantaneous move to the working pose refuses",
    captureRefusal(AutoMovieMotionHumanRefusal, () =>
      AutoMovieMotionHumanHeldTool.workHeld({
        ...context,
        params: { ...params, position: { ...position, seconds: 0 } },
      }),
    )?.axis,
    "position.seconds",
  );
  TestValidator.equals(
    "an unreachable pose refuses with an empty recourse list",
    captureRefusal(AutoMovieMotionHumanRefusal, () =>
      AutoMovieMotionHumanHeldTool.workHeld({
        ...context,
        params: {
          ...params,
          position: {
            ...position,
            pose: { ...pose, position: { x: 2, y: 0, z: 0 } },
          },
        },
      }),
    )?.kind,
    "reach",
  );
  TestValidator.equals(
    "zero squeeze time refuses",
    captureRefusal(AutoMovieMotionHumanRefusal, () =>
      AutoMovieMotionHumanHeldTool.workHeld({
        ...context,
        params: { ...params, squeeze: 0 },
      }),
    )?.axis,
    "at",
  );
  TestValidator.equals(
    "a fixed handle cannot drive the slider",
    captureRefusal(AutoMovieMotionHumanRefusal, () =>
      AutoMovieMotionHumanHeldTool.workHeld({
        ...context,
        params: { ...params, by: { ...params.by, site: "handle" } },
      }),
    )?.axis,
    "by.site",
  );
}

/** A drive on the clamp is keyed for the authored squeeze and return. */
function expectDrive(
  motion: IAutoMovieMotionHumanPrepared,
  tool: string,
  expected: readonly number[],
): void {
  const drive: IAutoMovieMotionHumanPreparedDrive | undefined = motion.drives[0];
  TestValidator.predicate(
    "the cycle drives only the clamp slider",
    motion.drives.length === 1 &&
      drive?.prop === tool &&
      drive.articulation === "slide" &&
      sameTimes(drive.travel.times, expected) &&
      nclose(motion.end, expected.at(-1)!, 1e-9),
  );
}
