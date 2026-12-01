import type {
  IAutoMovieMotionFrameSample,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedInput,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMoviePose,
} from "@automovie/interface";

import { joinHumanParts } from "../../compose/prepared/joinHumanParts";
import { orderHumanTracks } from "../../compose/prepared/orderHumanTracks";
import { AutoMovieMotionHumanEvaluator } from "../../perform/AutoMovieMotionHumanEvaluator";
import { PREPARED_POSTURE_SOLVER } from "../../perform/internal/PREPARED_POSTURE_SOLVER";
import { humanPostureHeadingAngles } from "../../posture/internal/humanPostureHeadingAngles";
import type { IHumanFrameReader } from "./IHumanFrameReader";
import { prepareHumanFrame } from "./prepareHumanFrame";

/*
 * The posture a command fits on at a second: the parts beneath
 * (`AutoMovieMotionHumanAuthoring.over`), the carrier's motion first under an
 * overlay, laid over the entry's displayed pose. Its joints are all written and
 * it holds no limb goal.
 *
 * The parts are joined, ordered and their frames prepared once; a second only
 * evaluates them.
 */
export function prepareHumanBeneath(
  context: IAutoMovieMotionHumanActionContext,
): (t: number) => IAutoMovieMotionHumanPosture {
  const under: IAutoMovieMotionHumanPosture = posed(
    context.entry.pose,
    context.entry.posture,
  );
  const beneath: readonly IAutoMovieMotionHumanPreparedPart[] =
    context.beneath ?? [];
  if (beneath.length === 0) return (): IAutoMovieMotionHumanPosture => under;
  const joined: IAutoMovieMotionHumanPreparedPart = joinHumanParts(beneath);
  const motion: IAutoMovieMotionHumanPrepared = {
    ...joined,
    tracks: orderHumanTracks(joined.tracks, joined.inputs),
    duration: Infinity,
    interrupts: {},
  };
  const frames: readonly IBeneathInput[] = joined.inputs.map(
    (input: IAutoMovieMotionHumanPreparedInput): IBeneathInput => ({
      sample: prepareHumanFrame(context, input.target)().sample,
      delay: input.delay ?? 0,
    }),
  );
  const body: IAutoMovieMotionHumanBody = context.body;
  return (t: number): IAutoMovieMotionHumanPosture =>
    AutoMovieMotionHumanEvaluator.sample({
      motion,
      body,
      seconds: t,
      inputs: frames.map(
        (frame: IBeneathInput): IAutoMovieMotionFrameSample =>
          frame.sample(t - frame.delay),
      ),
      beneath: under,
    }, PREPARED_POSTURE_SOLVER);
}

/* An input's frame and how many seconds behind it is read. */
interface IBeneathInput {
  sample: IHumanFrameReader["sample"];
  delay: number;
}

/*
 * A displayed pose as a posture of its joints alone; a pose with no root keeps
 * the posture's place and heading.
 */
function posed(
  pose: IAutoMoviePose,
  posture: IAutoMovieMotionHumanPosture,
): IAutoMovieMotionHumanPosture {
  const joints: IAutoMovieMotionHumanPosture["joints"] = {};
  for (const joint of pose.joints)
    joints[joint.bone] = [
      joint.flexion ?? 0,
      joint.abduction ?? 0,
      joint.twist ?? 0,
    ];
  return {
    ...(pose.root === null
      ? {
          root: posture.root,
          yaw: posture.yaw,
          pitch: posture.pitch,
          roll: posture.roll,
        }
      : {
          root: pose.root.translation,
          ...humanPostureHeadingAngles(pose.root.rotation),
        }),
    joints,
    limbs: {},
  };
}
