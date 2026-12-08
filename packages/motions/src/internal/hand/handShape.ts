import { AutoMovieEngineKinematics } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedJoint,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionInfluence,
} from "@automovie/interface";

import { prepareHumanPart } from "../action-preparation/prepareHumanPart";
import { HumanHandShape } from "../hand-kinematics/presets/HumanHandShape";
import { humanInfluenceKeys } from "../motion-influence/humanInfluenceKeys";
import { prepareHumanJointTrack } from "../prepared-tracks/prepareHumanJointTrack";
import { FINGERS } from "./FINGERS";
import { RAMP } from "./RAMP";

/**
 * Holds the fingers in a named shape (a fist, a flat palm, a point) over a
 * window, blended in and out.
 */
export function handShape<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanHand.IShaping<Instant>,
): IAutoMovieMotionHumanPreparedPart {
  const start: number = props.phases.time(props.start);
  const end: number =
    props.end === undefined ? props.phases.end : props.phases.time(props.end);
  const influence: IAutoMovieMotionInfluence =
    props.end === undefined
      ? {
          start: start,
          end: end,
          rise: RAMP * (end - start),
          fall: 0,
          peak: 1,
        }
      : props.phases.influence({ start: props.start, end: props.end });
  // A copy: the curl replaces entries of the shape's own table.
  const target: IAutoMovieMotionHumanPosture["joints"] = {
    ...HumanHandShape(props.side, props.shape),
  };
  const curl: number = props.curl ?? 0;
  if (curl !== 0)
    for (const digit of FINGERS)
      for (const bone of AutoMovieEngineKinematics.humanoidDigitBones(
        `${props.side}${digit}`,
      )) {
        const [flexion, abduction, twist] = target[bone] ?? [0, 0, 0];
        target[bone] = [flexion + curl, abduction, twist];
      }
  const bones: readonly AutoMovieHumanoidBone[] = Object.keys(
    target,
  ) as AutoMovieHumanoidBone[];
  return prepareHumanPart({
    tracks: bones.map(
      (bone: AutoMovieHumanoidBone): IAutoMovieMotionHumanPreparedJoint => {
        // The range clamp a curl past it ends at, once, since a fully
        // weighted replacement is written as it is.
        const kept: IAutoMovieJointPose = context.body.projection.values(
          bone,
          ...target[bone]!,
        );
        return prepareHumanJointTrack({
          ...humanInfluenceKeys(influence),
          bone,
          blend: "replace",
          angles: [
            {
              type: "stop",
              time: start,
              value: {
                x: kept.flexion ?? 0,
                y: kept.abduction ?? 0,
                z: kept.twist ?? 0,
              },
            },
          ],
        });
      },
    ),
  });
}
