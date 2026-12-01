import type {
  IAutoMovieJointPose,
  IAutoMovieMotionFrameSample,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedInput,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMoviePose,
} from "@automovie/interface";

import { joinHumanParts } from "../../compose/prepared/joinHumanParts";
import { orderHumanTracks } from "../../compose/prepared/orderHumanTracks";
import { evaluatePreparedTracks } from "../../perform/internal/evaluatePreparedTracks";
import { displayHumanPosture } from "../../posture/internal/displayHumanPosture";
import { humanPostureHeadingAngles } from "../../posture/internal/humanPostureHeading";
import { AutoMovieMotionHumanFrame } from "../AutoMovieMotionHumanFrame";

/*
 * The posture a command fits on at one key second: the parts beneath
 * (`AutoMovieMotionHumanAuthoring.over`) laid over the entry's displayed pose,
 * or over the carrier's under an overlay. Its joints are all written and it
 * holds no limb goal.
 *
 * It evaluates prepared data once, so a command calls it at its keys alone.
 */
export function readHumanBeneath(
  context: IAutoMovieMotionHumanActionContext,
  seconds: number,
): IAutoMovieMotionHumanPosture {
  const under: IAutoMovieMotionHumanPosture = posed(
    context.carrier === undefined
      ? context.entry.pose
      : carried(context, context.carrier, seconds),
    context.entry.posture,
  );
  const beneath: readonly IAutoMovieMotionHumanPreparedPart[] =
    context.beneath ?? [];
  if (beneath.length === 0) return under;
  const joined: IAutoMovieMotionHumanPreparedPart = joinHumanParts(beneath);
  return evaluatePreparedTracks(
    {
      motion: {
        ...joined,
        tracks: orderHumanTracks(joined.tracks),
        duration: Infinity,
      },
      body: context.body,
      seconds,
      inputs: Object.fromEntries(
        joined.inputs.map(
          (
            input: IAutoMovieMotionHumanPreparedInput,
          ): [string, IAutoMovieMotionFrameSample] => [
            input.name,
            AutoMovieMotionHumanFrame.sample(context, {
              target: input.target,
              seconds: seconds - (input.delay ?? 0),
            }),
          ],
        ),
      ),
    },
    under,
  );
}

/*
 * The carrier's displayed pose at a second; its limb goals are fitted there,
 * once for the key.
 */
function carried(
  context: IAutoMovieMotionHumanActionContext,
  carrier: IAutoMovieMotionHumanActionContext.ICarrier,
  seconds: number,
): IAutoMoviePose {
  context.work?.({
    kind: "fit",
    operation: "displayHumanPosture",
    command: "readHumanBeneath",
  });
  return displayHumanPosture(context.body, carrier.posture(seconds));
}

/*
 * A displayed pose as a posture of its joints alone; a pose with no root keeps
 * the posture's place and heading.
 */
function posed(
  pose: IAutoMoviePose,
  posture: IAutoMovieMotionHumanPosture,
): IAutoMovieMotionHumanPosture {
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
    joints: Object.fromEntries(
      pose.joints.map(
        (
          joint: IAutoMovieJointPose,
        ): [IAutoMovieJointPose["bone"], readonly [number, number, number]] => [
          joint.bone,
          [joint.flexion ?? 0, joint.abduction ?? 0, joint.twist ?? 0],
        ],
      ),
    ),
    limbs: {},
  };
}
