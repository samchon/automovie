import {
  AutoMovieEngineKinematics,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanComposed,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanSegment,
  IAutoMoviePose,
  IAutoMoviePoseRig,
  IAutoMoviePoseState,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { STEP as HUMAN_SEGMENT_CLOCK_STEP } from "../action-placement/human-segment-clock/STEP";
import { HUMAN_BONES_FEET } from "../body-kinematics/HUMAN_BONES_FEET";
import { humanRig } from "../body-kinematics/humanRig";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import type { IContinued as IPrepareContinueHumanFrameContinued } from "../frame-composition/prepare-continue-human-frame/IContinued";
import { prepareContinueHumanFrame } from "../frame-composition/prepareContinueHumanFrame";
import { preparePosedHumanFrame } from "../frame-composition/preparePosedHumanFrame";
import { prepareReadHumanSupports } from "../human-contact-windows/prepareReadHumanSupports";
import { prepareHumanBaseAfter } from "../law/prepareHumanBaseAfter";
import { prepareEntryPosture } from "./prepare-read-human-entry/prepareEntryPosture";
import { prepareFoot } from "./prepare-read-human-entry/prepareFoot";
import { prepareHeld } from "./prepare-read-human-entry/prepareHeld";
import { prepareShown } from "./prepare-read-human-entry/prepareShown";
import { second } from "./prepare-read-human-entry/second";

/**
 * The state an action enters from at a film second: the pose its performer
 * shows there, with the one-sided rates of the motion it leaves, and the
 * posture a following action carries, its goals included, without the native
 * breath, which is evaluated on the film clock when the pose is shown.
 *
 * Its rates are read on the leaving action's fits continued from the entry's
 * (`prepareContinueHumanFrame`) to the tolerance the cut's inertialization asks over
 * `blend`, the reading the cut's offset takes too; a body with no previous
 * action, or one entered over it, reads its samples as shown.
 */
export function prepareReadHumanEntry(
  person: IAutoMovieMotionHumanSegment.IPerson,
  previous: IAutoMovieMotionHumanSegment | undefined,
): (
  t: number,
  blend?: number,
) => IAutoMovieMotionHumanEntryState {
  const body: IAutoMovieMotionHumanBody = person.performer.body;
  const step: number = HUMAN_SEGMENT_CLOCK_STEP;
  const rig: IAutoMoviePoseRig = humanRig(body);
  const supportsAt: ReturnType<typeof prepareReadHumanSupports> =
    prepareReadHumanSupports(previous, person.performer.at.y);
  const holdsAt: ReturnType<typeof prepareHeld> = prepareHeld(person.holds);
  const sampled: ReturnType<
    typeof AutoMovieEngineMotionSampling.prepareSamplePoseVelocity
  > = AutoMovieEngineMotionSampling.prepareSamplePoseVelocity(
    AutoMovieEngineKinematics.preparePoseJointCodec(rig),
    step,
    "before",
  );
  const feetOf: ReturnType<typeof preparePoseBones> = preparePoseBones(
    body,
    HUMAN_BONES_FEET,
  );
  const left: ReturnType<typeof prepareFoot> = prepareFoot("left", step);
  const right: ReturnType<typeof prepareFoot> = prepareFoot("right", step);
  if (previous === undefined) {
    const pose: IAutoMoviePose = person.standing;
    // A standing entry has the same pose and rates at every schedule trial.
    const state: IAutoMoviePoseState = sampled((): IAutoMoviePose => pose, 0);
    const feet: IAutoMovieResolvedBones = feetOf(pose);
    const bones: readonly IAutoMovieResolvedBones[] = [feet, feet, feet];
    return (t: number): IAutoMovieMotionHumanEntryState => {
      const supports: IAutoMovieMotionHumanEntryState.ISupport[] =
        supportsAt(t);
      return {
        time: t,
        pose: state.pose,
        velocity: state.velocity,
        acceleration: AutoMovieEngineVector3.create(),
        posture: person.initial,
        feet: {
          left: left(feet, bones, supports),
          right: right(feet, bones, supports),
        },
        supports,
        base: { kind: "standing" },
        ...holdsAt(t),
      };
    };
  }
  // The action left is read itself, before its entry and past its end alike.
  const posed: (posture: IAutoMovieMotionHumanPosture) => IAutoMoviePose =
    preparePosedHumanFrame(body);
  const { read: action }: IAutoMovieMotionHumanComposed = previous.composed;
  const postureAt: ReturnType<typeof prepareEntryPosture> =
    prepareEntryPosture(person, previous);
  const base: ReturnType<typeof prepareHumanBaseAfter> = prepareHumanBaseAfter({
    declared: previous.motion.ends,
  });
  const { offset: start }: IAutoMovieMotionHumanSegment = previous;
  const { end: duration } = previous.motion;
  const from: Omit<
    NonNullable<IAutoMovieMotionHumanEntryState["from"]>,
    "share"
  > = {
    name: previous.name,
    family: previous.motion.family ?? previous.name,
    params: previous.params,
    motion: previous.motion,
    offset: start,
  };
  const entered: IAutoMovieMotionHumanBase = previous.context.entry.base;
  const shown: ReturnType<typeof prepareShown> = prepareShown(
    action,
    posed,
    step,
    sampled,
  );
  const continued: ReturnType<typeof prepareContinueHumanFrame> =
    prepareContinueHumanFrame(
      (
        t: number,
        near?: IAutoMovieMotionHumanComposed.INear,
      ): IAutoMovieMotionHumanComposed.IShown => action(t, undefined, near),
      posed,
      "before",
      sampled,
    );
  return (t: number, blend?: number): IAutoMovieMotionHumanEntryState => {
    const read: IPrepareContinueHumanFrameContinued =
      blend === undefined || blend === 0 ? shown(t) : continued(t, blend);
    const { state, samples }: IPrepareContinueHumanFrameContinued = read;
    const instant: IAutoMovieResolvedBones = feetOf(state.pose);
    const feet: readonly IAutoMovieResolvedBones[] = samples.map(
      (pose: IAutoMoviePose): IAutoMovieResolvedBones =>
        pose === state.pose ? instant : feetOf(pose),
    );
    const supports: IAutoMovieMotionHumanEntryState.ISupport[] = supportsAt(t);
    const share: number = (t - start) / duration;
    return {
      time: t,
      pose: state.pose,
      velocity: state.velocity,
      acceleration: second(
        samples.map(
          (pose: IAutoMoviePose): IAutoMovieVector3 => pose.root!.translation,
        ),
        step,
      ),
      posture: postureAt(t) ?? read.posture,
      feet: {
        left: left(instant, feet, supports),
        right: right(instant, feet, supports),
      },
      supports,
      base: base({ entered, supports, ratio: share }),
      ...holdsAt(t),
      from: { ...from, share: Math.min(1, Math.max(0, share)) },
    };
  };
}
