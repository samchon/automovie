import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
} from "@automovie/engine";
import type {
  IAutoMovieJointPose,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanGesture,
  IAutoMovieMotionHumanPerformer,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMovieMotionHumanSegment,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanEveryday,
  AutoMovieMotionHumanGesture,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanPose,
  AutoMovieMotionHumanPosture,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * A chin lift's displayed head extension over a changing carrier posture.
 *
 * 1. The gesture prepares, holds for the authored quarter second, and
 *    retracts over the carrier's changing head angle and planted feet.
 * 2. Reads replay at the exact retraction cue and at the end.
 * 3. A caller's clock with zero-length transports holds the raised head at
 *    both edges, added to the carrier's live angles.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the gesture phases, retraction cue and collapsed carrier transports.
 * @evidence contracts/development/testing.md#behavioral-verification Calls Everyday.gesture in a placed performance, and binds the same public gesture command to a second clock over a live posture.
 * @evidence contracts/development/testing.md#independent-expectations The neutral 15-degree extension, authored hold, minimum-jerk quarter marks and fixture's carrier angles provide independent expectations.
 */
export async function test_motions_everyday_gesture_chin_lift_tracks(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  checkCarriedGesture(body);
  checkBoundClock(body);
}

/* Clinical flexion is signed, so the neutral chin lift extends by -15 degrees. */
const EXTENSION: number = -15;
const CARRIER_DURATION: number = 2;
const CARRIER_FLEXION: number = 8;

/* Sample the occurrence's displayed head and supports on its natural clock. */
function checkCarriedGesture(body: IAutoMovieMotionHumanBody): void {
  const subject: string = "actor";
  const performer: IAutoMovieMotionHumanPerformer = {
    subject,
    body,
    at: { x: 0, y: 0, z: 0 },
    yaw: 0,
    proficiency: { type: "level", level: "trained" },
  };
  const gesture: AutoMovieMotionHumanChain = AutoMovieMotionHumanChain.subject(
    subject,
  )
    .play({ name: "stand", template: carry, params: {} })
    .over((overlay: AutoMovieMotionHumanChain): AutoMovieMotionHumanChain =>
      overlay.play({
        name: "gesture",
        template: AutoMovieMotionHumanEveryday.gesture,
        params: { kind: "chinLift", hold: 0.25 },
      }),
    );
  const performance: AutoMovieMotionHumanPerformance =
    new AutoMovieMotionHumanPerformance({
      seed: "chin-lift",
      performers: [performer],
      composition: gesture.node,
    });
  const { motion, offset, channels }: IAutoMovieMotionHumanSegment.IOverlay =
    performance.overlays(subject)[0]!;
  TestValidator.equals("only the head is claimed on the carrier", channels, [
    "head",
  ]);
  checkHeadTrack(motion);
  const events: readonly [string, number][] = motion.events.map(
    ({ name, time }: IAutoMovieMotionEvent): [string, number] => [name, time],
  );
  TestValidator.equals(
    "gesture cues in order",
    events.map(([name]: [string, number]): string => name),
    ["prepare", "strokeStart", "strokeEnd", "retract"],
  );
  TestValidator.predicate(
    "bindings keep the transport, stroke and authored hold durations",
    events.every(([, time]: [string, number], i: number): boolean =>
      nclose(time, [0, 0.3, 1.1, 1.35][i]!),
    ) &&
      nclose(motion.end, 1.65),
  );
  TestValidator.equals(
    "another gesture can cut at the retraction cue",
    motion.interrupts.gesture?.[0]?.window.start,
    "retract",
  );

  const pose: (t: number) => IAutoMoviePose = performance.pose(subject);
  const bones: (t: number) => IAutoMovieResolvedBones = performance.bones(
    subject,
  );
  const feet: IAutoMovieResolvedBones = bones(offset);
  const ankles: readonly number[] = [
    AutoMovieEngineBoneIndex.leftFoot,
    AutoMovieEngineBoneIndex.rightFoot,
  ];
  const retraction: number = offset + events[3]![1];
  const end: number = offset + motion.end;
  const before: IAutoMoviePose = pose(retraction);
  const rest: number = headFlexion(pose(offset));
  // Flash and Hogan's minimum jerk is 53/512 of the move one quarter in.
  const quarter: number = 53 / 512;
  for (const [time, share] of [
    [end, 0],
    [offset + 0.225, 1 - quarter],
    [offset + events[1]![1], 1],
    [offset + events[2]![1], 1],
    [retraction + 0.075, 1 - quarter],
    [retraction, 1],
    [offset, 0],
    [end, 0],
  ] as const) {
    TestValidator.predicate(
      `displayed head extension at ${time} s`,
      nclose(
        headFlexion(pose(time)),
        rest + carrierFlexion(time - offset) + EXTENSION * share,
      ),
    );
    const shown: IAutoMovieResolvedBones = bones(time);
    TestValidator.predicate(
      `both foot plants are displayed at ${time} s`,
      ankles.every((i: number): boolean =>
        vclose(
          shown[i]!.worldPosition,
          feet[i]!.worldPosition,
          AutoMovieEngineFilmTolerance.SITE,
        ),
      ),
    );
  }
  TestValidator.equals("the retraction pose replays", pose(retraction), before);
}

/* The fixture's authored minimum-jerk rise, measured from the carrier's start. */
function carrierFlexion(t: number): number {
  const u: number = t / CARRIER_DURATION;
  return CARRIER_FLEXION * u ** 3 * (10 + u * (-15 + 6 * u));
}

/* Move the head throughout the gesture on a prepared carrier. */
function carry(
  context: IAutoMovieMotionHumanActionContext,
): IAutoMovieMotionHumanPrepared {
  const phases: IAutoMovieMotionHumanPhases<"carry" | "start" | "end"> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [{ name: "carry", length: CARRIER_DURATION, fixed: true }],
    });
  return AutoMovieMotionHumanAuthoring.prepare(context, {
    phases,
    base: AutoMovieMotionHumanBase.entered(context, { phases }),
    parts: [
      AutoMovieMotionHumanPose.add(context, {
        phases,
        start: "start",
        end: "end",
        rise: CARRIER_DURATION,
        fall: 0,
        angles: { head: [CARRIER_FLEXION, 0, 0] },
      }),
    ],
    yields: ["head"],
  });
}

/* Bind a step at entry and carry the plateau through a zero-length return. */
function checkBoundClock(body: IAutoMovieMotionHumanBody): void {
  const entry: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanGesture.IParams> =
    motionActionContext<IAutoMovieMotionHumanGesture.IParams>(body, {
      kind: "chinLift",
    });
  function beneath(t: number): IAutoMovieMotionHumanPosture {
    return {
      ...entry.entry.posture,
      joints: { ...entry.entry.posture.joints, head: [8 + 4 * t, 0, 0] },
    };
  }
  const context: typeof entry = {
    ...entry,
    carrier: {
      name: "stand",
      posture: (): never => {
        throw new Error("The prepared gesture reads the laid carrier instead");
      },
      frame: (): never => {
        throw new Error("The head reads no carrier frame");
      },
    },
  };
  const phases: IAutoMovieMotionHumanPhases<IAutoMovieMotionHumanGesture.Instant> =
    AutoMovieMotionHumanPhases.sequence(context, {
      phases: [
        { name: "prepare", length: 0, fixed: true },
        { name: "strokeStart", length: 0.6, fixed: true },
        { name: "strokeEnd", length: 0, fixed: true },
        { name: "retract", length: 0, fixed: true },
      ],
    });
  const bound: IAutoMovieMotionHumanGesture.IBoundStroke =
    AutoMovieMotionHumanGesture.prepareStroke(context, context.params).bind(
      phases,
    );
  checkHeadTrack(bound.part);
  const motion: IAutoMovieMotionHumanPrepared =
    AutoMovieMotionHumanAuthoring.prepare(context, {
      phases,
      base: bound.part,
      parts: [],
    });
  const read: ReturnType<typeof AutoMovieMotionHumanEvaluator.prepareRead> =
    AutoMovieMotionHumanEvaluator.prepareRead(body, motion);
  const display: ReturnType<typeof AutoMovieMotionHumanPosture.prepareDisplay> =
    AutoMovieMotionHumanPosture.prepareDisplay(body);
  for (const t of [0.6, 0, 0.2, 0.6, 0]) {
    const shown: IAutoMoviePose = display(read(t, [], ["head"], beneath(t)));
    TestValidator.predicate(
      `the chosen clock adds the extension to the live head at ${t} s`,
      nclose(headFlexion(shown), 8 + 4 * t + EXTENSION),
    );
  }
}

/* Check the overlay's sole additive head track. */
function checkHeadTrack(
  part: Pick<IAutoMovieMotionHumanPrepared, "tracks">,
): void {
  TestValidator.equals(
    "the overlay publishes only a head track",
    part.tracks.map((track: IAutoMovieMotionHumanPreparedTrack): string[] =>
      track.type === "joint"
        ? [track.type, track.bone, track.blend]
        : [track.type],
    ),
    [["joint", "head", "add"]],
  );
}

/* Read the clinical angle from the displayed pose. */
function headFlexion(pose: IAutoMoviePose): number {
  return (
    pose.joints.find(({ bone }: IAutoMovieJointPose): boolean => bone === "head")!
      .flexion ?? 0
  );
}
