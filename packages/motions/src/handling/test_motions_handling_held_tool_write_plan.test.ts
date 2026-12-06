import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineRigidTransform,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedLimb,
  IAutoMovieMotionHumanProp,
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
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";
import { HeldToolPlan } from "../../../../tooling/test-runner/src/support/motions/handling/HeldToolPlan";

type IHeldEntry = HeldToolPlan.IHeldEntry;
const {
  IDENTITY, ZERO, expectEvents, expectGrip, heldEntry, prepareToolPoint, sameTimes,
} = HeldToolPlan;

/**
 * Writing joins pen-down and lift cues to one retained-grip trace.
 *
 * Scenarios:
 * 1. A two-segment mark has unequal segment lengths in time. The arm plan uses
 *    the same clock as the landing and lift cues and references the paper site.
 * 2. The hand keeps the pen across the self-cut at the end of the lift.
 * 3. The displayed nib follows the page points and replays after a backward read.
 * 4. A missing tip, a zero-duration segment and a lift on the page each refuse.
 *
 * @evidence contracts/development/testing.md#behavioral-verification Prepare the public writing template and read its displayed hand at authored action seconds.
 * @evidence contracts/development/testing.md#independent-expectations Compare the displayed nib to literal page coordinates and check entry, lift, custody and adjacent refusals.
 * @evidence contracts/development/common.md#meaningful-documentation Covers the writing clock, displayed waypoints, retained grip and typed refusals.
 */
export async function test_motions_handling_held_tool_write_plan(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const { posture, wrist }: IHeldEntry = heldEntry(body);
  const tip: IAutoMovieVector3 = { x: 0.025, y: -0.01, z: 0.01 };
  const pen: IAutoMovieMotionHumanProp = {
    subject: "pen",
    frame: { position: wrist.position, rotation: IDENTITY },
    points: { nib: { point: tip, normal: { x: 0, y: 1, z: 0 } } },
  };
  const nib: IAutoMovieVector3 =
    AutoMovieEngineRigidTransform.preparePoint(pen.frame)(tip);
  const paper: IAutoMovieMotionHumanProp = {
    subject: "paper",
    frame: { position: { ...nib, y: nib.y - 0.012 }, rotation: IDENTITY },
    points: {},
    affordances: [testAffordance("page", "surface", ZERO)],
  };
  const params: AutoMovieMotionHumanHeldTool.IWrite = {
    tool: pen.subject,
    tip: "nib",
    side: "right",
    surface: { type: "site", entity: paper.subject, site: "page" },
    ready: { x: 0, y: 0.012, z: 0 },
    first: { x: 0, z: 0 },
    segments: [
      { point: { x: 0.01, z: 0 }, seconds: 0.25 },
      { point: { x: 0.01, z: 0.015 }, seconds: 0.375 },
    ],
    lifted: { x: 0.01, y: 0.008, z: 0.015 },
    approach: 0.125,
    lift: 0.25,
  };
  const context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanHeldTool.IWrite> =
    motionActionContext(body, params, {
      posture,
      props: [pen, paper],
      holds: { right: pen.subject },
    });
  const motion: IAutoMovieMotionHumanPrepared =
    AutoMovieMotionHumanHeldTool.write(context);
  expectEvents(motion, [
    ["strokeStart", 0.125],
    ["strokeEnd", 0.75],
  ]);
  TestValidator.equals("landing is decisive", motion.decisive, "strokeStart");
  const arm: IAutoMovieMotionHumanPreparedLimb | undefined = motion.tracks.find(
    (track): track is IAutoMovieMotionHumanPreparedLimb =>
      track.type === "limb" && track.limb === "rightArm",
  );
  TestValidator.predicate(
    "the holding arm has keys at entry, contact, the interior vertex, release and lift",
    arm !== undefined && sameTimes(arm.position.times, [0, 0.125, 0.375, 0.75, 1]),
  );
  TestValidator.equals(
    "the trace reads the named paper site",
    motion.inputs.map((input) => input.target),
    [params.surface],
  );
  expectGrip(motion, "write", pen.subject);
  const toolAt: (t: number) => IAutoMovieVector3 =
    prepareToolPoint(context, motion, wrist, nib);
  const pagePoint: (point: IAutoMovieVector3) => IAutoMovieVector3 =
    AutoMovieEngineRigidTransform.preparePoint(paper.frame);
  const interior: IAutoMovieVector3 = toolAt(0.375);
  for (const [time, x, y, z] of [
    [0.75, 0.01, 0, 0.015],
    [0, 0, 0.012, 0],
    [0.125, 0, 0, 0],
    [1, 0.01, 0.008, 0.015],
    [0.375, 0.01, 0, 0],
  ] as const) {
    TestValidator.predicate(
      `the nib occupies its authored paper point at ${time} s`,
      vclose(
        toolAt(time),
        pagePoint({ x, y, z }),
        AutoMovieEngineFilmTolerance.REFINEMENT,
      ),
    );
  }
  TestValidator.predicate(
    "the interior vertex replays",
    vclose(toolAt(0.375), interior),
  );

  TestValidator.equals(
    "a tip the pen does not declare refuses",
    captureRefusal(AutoMovieMotionHumanRefusal, () =>
      AutoMovieMotionHumanHeldTool.write({
        ...context,
        params: { ...params, tip: "absent" },
      }),
    )?.axis,
    "effector.site",
  );
  TestValidator.equals(
    "a zero-length time for a distinct pen segment refuses",
    captureRefusal(AutoMovieMotionHumanRefusal, () =>
      AutoMovieMotionHumanHeldTool.write({
        ...context,
        params: {
          ...params,
          segments: [
            { ...params.segments[0], seconds: 0 },
            params.segments[1]!,
          ],
        },
      }),
    )?.axis,
    "ratios",
  );
  TestValidator.equals(
    "a lift ending on the page refuses",
    captureRefusal(AutoMovieMotionHumanRefusal, () =>
      AutoMovieMotionHumanHeldTool.write({
        ...context,
        params: { ...params, lifted: { ...params.lifted, y: 0 } },
      }),
    )?.axis,
    "lifted.y",
  );
}
