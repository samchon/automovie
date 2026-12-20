import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieBlendshapeChannel,
  IAutoMovieExpression,
  IAutoMovieJointPose,
  IAutoMovieLookAt,
  IAutoMovieLookAtBone,
  IAutoMovieMotionSample,
} from "@automovie/interface";

import { AutoMovieGeometryGazeAimOperations as SharedGazeAim } from "@automovie/geometry";
const GAZE_CHANNELS = SharedGazeAim.GAZE_CHANNELS;
import { GAZE_PRESETS } from "./GAZE_PRESETS";
import type { IEyeChannels } from "./IEyeChannels";
import type { IGazePreset } from "./IGazePreset";
import type { IGazeTurn } from "./IGazeTurn";
import { LEFT_EYE } from "./LEFT_EYE";
import { RIGHT_EYE } from "./RIGHT_EYE";
import { addGazeTurn } from "./addGazeTurn";

const clampUnitInterval = AutoMovieGeometryMath.clampUnitInterval;

export function prepareResolveLookAt(
  lookAt: IAutoMovieLookAt | undefined,
): (sample: IAutoMovieMotionSample) => IAutoMovieMotionSample {
  if (lookAt?.type !== "bone")
    return (sample: IAutoMovieMotionSample): IAutoMovieMotionSample => sample;
  const range: IAutoMovieLookAtBone = lookAt;
  return (sample: IAutoMovieMotionSample): IAutoMovieMotionSample => {
    const expression: IAutoMovieExpression | null = sample.expression;
    if (expression === null) return sample;

    const preset: IGazePreset | undefined = GAZE_PRESETS.find(
      (entry: IGazePreset): boolean => entry.preset === expression.preset,
    );

  // Each channel's own listed weight, the last one listed, at its place.
    const listed: (number | undefined)[] = [];
    const unlisted: IAutoMovieBlendshapeChannel[] = [];
    for (const channel of expression.blendshapes ?? []) {
      const place: number = GAZE_CHANNELS.indexOf(channel.channel);
      if (place < 0) unlisted.push(channel);
      else listed[place] = channel.weight;
    }
    if (preset === undefined && listed.length === 0) return sample;

    const intensity: number = clampUnitInterval(expression.intensity);
  // A listed channel holds its own weight; another holds the preset's.
    function weight(place: number): number {
      const own: number | undefined = listed[place];
      if (own !== undefined) return clampUnitInterval(own);
      const factor: number | undefined = preset?.factors[place];
      return factor === undefined
        ? 0
        : Math.max(0, clampUnitInterval(intensity * factor));
    }

    function flexion(eye: IEyeChannels): number {
      return (
      weight(eye.down) * range.verticalDown -
      weight(eye.up) * range.verticalUp
    );
    }
    const left: IGazeTurn = {
    bone: "leftEye",
    flexion: flexion(LEFT_EYE),
    twist:
      weight(LEFT_EYE.out) * range.horizontalOuter -
      weight(LEFT_EYE.in) * range.horizontalInner,
  };
    const right: IGazeTurn = {
    bone: "rightEye",
    flexion: flexion(RIGHT_EYE),
    twist:
      weight(RIGHT_EYE.in) * range.horizontalInner -
      weight(RIGHT_EYE.out) * range.horizontalOuter,
  };

    let leftPosed: boolean = false;
    let rightPosed: boolean = false;
    const joints: IAutoMovieJointPose[] = sample.pose.joints.map(
    (joint: IAutoMovieJointPose): IAutoMovieJointPose => {
      if (joint.bone !== left.bone && joint.bone !== right.bone) return joint;
      const turn: IGazeTurn = joint.bone === left.bone ? left : right;
      if (turn === left) leftPosed = true;
      else rightPosed = true;
      return {
        ...joint,
        flexion: addGazeTurn(joint.flexion, turn.flexion),
        twist: addGazeTurn(joint.twist, turn.twist),
      };
    },
  );
    for (const turn of [left, right])
    if (
      (turn.flexion !== 0 || turn.twist !== 0) &&
      !(turn === left ? leftPosed : rightPosed)
    )
      joints.push({
        bone: turn.bone,
        flexion: addGazeTurn(null, turn.flexion),
        abduction: null,
        twist: addGazeTurn(null, turn.twist),
      });

    return {
      pose: { ...sample.pose, joints },
      expression: {
        preset: preset === undefined ? expression.preset : "neutral",
        intensity: expression.intensity,
        blendshapes: expression.blendshapes === null ? null : unlisted,
      },
    };
  };
}
