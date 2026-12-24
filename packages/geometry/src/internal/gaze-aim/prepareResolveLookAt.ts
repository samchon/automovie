import type {
  AutoMovieExpressionPreset,
  IAutoMovieBlendshapeChannel,
  IAutoMovieExpression,
  IAutoMovieJointPose,
  IAutoMovieLookAt,
  IAutoMovieLookAtBone,
  IAutoMovieMotionSample,
} from "@automovie/interface";

import { addTurn } from "../joint-motions/addTurn";
import { clampUnitInterval } from "../scalar-arithmetic/scalarArithmetic/clampUnitInterval";
import { GAZE_CHANNELS } from "./GAZE_CHANNELS";
import { GAZE_PRESETS } from "./GAZE_PRESETS";
import type { IEyeChannels } from "./IEyeChannels";
import type { IGazePreset } from "./IGazePreset";
import type { IGazeTurn } from "./IGazeTurn";
import { LEFT_EYE } from "./LEFT_EYE";
import { RIGHT_EYE } from "./RIGHT_EYE";

export function prepareResolveLookAt(
  lookAt: IAutoMovieLookAt | undefined,
): (sample: IAutoMovieMotionSample) => IAutoMovieMotionSample {
  if (lookAt?.type !== "bone")
    return (sample: IAutoMovieMotionSample): IAutoMovieMotionSample => sample;
  const range: IAutoMovieLookAtBone = lookAt;
  return (sample: IAutoMovieMotionSample): IAutoMovieMotionSample => {
    const expression: IAutoMovieExpression | null = sample.expression;
    if (expression === null) return sample;

    const { leaving } = expression;
    const shown: readonly { preset: IGazePreset; intensity: number }[] = [
      expression,
      ...(leaving ? [leaving] : []),
    ].flatMap(({ preset: name, intensity }) => {
      const preset: IGazePreset | undefined = GAZE_PRESETS.find(
        (entry: IGazePreset): boolean => entry.preset === name,
      );
      return preset ? [{ preset, intensity: clampUnitInterval(intensity) }] : [];
    });

    // Each channel's own listed weight, the last one listed, at its place.
    const listed: (number | undefined)[] = [];
    const unlisted: IAutoMovieBlendshapeChannel[] = [];
    for (const channel of expression.blendshapes ?? []) {
      const place: number = GAZE_CHANNELS.indexOf(channel.channel);
      if (place < 0) unlisted.push(channel);
      else listed[place] = channel.weight;
    }
    if (shown.length === 0 && listed.length === 0) return sample;

    // A listed channel holds its own weight; another holds the presets'.
    function weight(place: number): number {
      const own: number | undefined = listed[place];
      if (own !== undefined) return clampUnitInterval(own);
      let sum: number = 0;
      for (const { preset, intensity } of shown)
        sum += intensity * (preset.factors[place] ?? 0);
      return clampUnitInterval(sum);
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
          flexion: addTurn(joint.flexion, turn.flexion),
          twist: addTurn(joint.twist, turn.twist),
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
          flexion: addTurn(null, turn.flexion),
          abduction: null,
          twist: addTurn(null, turn.twist),
        });

    // The eyes have taken the gaze presets over, so the face keeps the others.
    function gazes(name: AutoMovieExpressionPreset): boolean {
      return GAZE_PRESETS.some(
        (entry: IGazePreset): boolean => entry.preset === name,
      );
    }
    return {
      pose: { ...sample.pose, joints },
      expression: {
        preset: gazes(expression.preset) ? "neutral" : expression.preset,
        intensity: expression.intensity,
        ...(leaving && !gazes(leaving.preset) && { leaving }),
        blendshapes: expression.blendshapes === null ? null : unlisted,
      },
    };
  };
}
