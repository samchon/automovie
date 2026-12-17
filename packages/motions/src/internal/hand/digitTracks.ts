import {
  AutoMovieCoreKinematics,
  type AutoMovieCoreMotionKeyCurve,
} from "@automovie/core";
import type {
  AutoMovieHumanDigit,
  AutoMovieHumanoidBone,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPreparedJoint,
  IAutoMoviePose,
} from "@automovie/interface";

import { prepareFitHumanDigits } from "../body-kinematics/prepareFitHumanDigits";
import { prepareHumanJointTrack } from "../prepared-tracks/prepareHumanJointTrack";
import type { IDigitKey } from "./IDigitKey";

/**
 * Digit goals at keys as joint tracks of their digits' bones, keyed there:
 * each key's goals fitted once on the entry pose by the digit fit
 * (`fitHumanDigits`), so a goal is given in the entry hand's frame,
 * or on a bone (`on`). The tracks run from the first key to the last.
 */
export function digitTracks(
  context: IAutoMovieMotionHumanActionContext,
  keys: readonly IDigitKey[],
  command: string,
  audit?: (key: IDigitKey, pose: IAutoMoviePose) => void,
): IAutoMovieMotionHumanPreparedJoint[] {
  const fit: ReturnType<typeof prepareFitHumanDigits> = prepareFitHumanDigits(
    context.body,
  );
  const fitted: IAutoMoviePose[] = keys.map(
    (key: IDigitKey): IAutoMoviePose => {
      context.work?.({ kind: "fit", operation: "fitHumanDigits", command });
      const pose: IAutoMoviePose = fit(context.entry.pose, key.digits);
      audit?.(key, pose);
      return pose;
    },
  );
  // Each fitted pose's joints by their bones, read once where the fit gives
  // them.
  const jointsOf: Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointPose>>[] =
    fitted.map((pose: IAutoMoviePose) => {
      const byBone: Partial<
        Record<AutoMovieHumanoidBone, IAutoMovieJointPose>
      > = {};
      for (const joint of pose.joints)
        if (byBone[joint.bone] === undefined) byBone[joint.bone] = joint;
      return byBone;
    });
  const named: AutoMovieHumanDigit[] = keys.flatMap(
    (key: IDigitKey): AutoMovieHumanDigit[] =>
      Object.keys(key.digits) as AutoMovieHumanDigit[],
  );
  const bones: AutoMovieHumanoidBone[] = named
    .filter(
      (digit: AutoMovieHumanDigit, i: number): boolean =>
        named.indexOf(digit) === i,
    )
    .flatMap((digit: AutoMovieHumanDigit): AutoMovieHumanoidBone[] =>
      AutoMovieCoreKinematics.humanoidDigitBones(digit),
    );
  return bones.map(
    (bone: AutoMovieHumanoidBone): IAutoMovieMotionHumanPreparedJoint =>
      prepareHumanJointTrack({
        start: keys[0]!.time,
        end: keys[keys.length - 1]!.time,
        bone,
        blend: "replace",
        angles: keys.map(
          (
            key: IDigitKey,
            i: number,
          ): AutoMovieCoreMotionKeyCurve.IVectorKey => {
            const joint: IAutoMovieJointPose | undefined = jointsOf[i]![bone];
            return {
              type: "stop",
              time: key.time,
              value: {
                x: joint?.flexion ?? 0,
                y: joint?.abduction ?? 0,
                z: joint?.twist ?? 0,
              },
            };
          },
        ),
      }, "generatedStops"),
  );
}
