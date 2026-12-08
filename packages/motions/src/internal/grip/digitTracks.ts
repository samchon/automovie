import { AutoMovieEngineMotionKeyCurve } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanPreparedJoint,
} from "@automovie/interface";

import { prepareHumanJointTrack } from "../prepared-tracks/prepareHumanJointTrack";
import type { IDigitKey } from "./IDigitKey";

/**
 * One joint track per digit bone the keyed shapes set, replacing the digits
 * beneath under the weight: the first and the last shape stops, the others
 * passes.
 */
export function digitTracks(
  shapes: readonly IDigitKey[],
  weight: readonly AutoMovieEngineMotionKeyCurve.IKey[],
  window: { start: number; end: number },
): IAutoMovieMotionHumanPreparedJoint[] {
  // Every shape sets the same digit bones but for a flat hand's opening, so
  // each bone is taken at its first appearance.
  const all: readonly AutoMovieHumanoidBone[] = shapes.flatMap(
    (shape: IDigitKey): AutoMovieHumanoidBone[] =>
      Object.keys(shape.joints) as AutoMovieHumanoidBone[],
  );
  const bones: readonly AutoMovieHumanoidBone[] = all.filter(
    (bone: AutoMovieHumanoidBone, i: number): boolean =>
      all.indexOf(bone) === i,
  );
  return bones.map(
    (bone: AutoMovieHumanoidBone): IAutoMovieMotionHumanPreparedJoint =>
      prepareHumanJointTrack({
        start: window.start,
        end: window.end,
        weight,
        bone,
        blend: "replace",
        angles: shapes.map(
          (
            shape: IDigitKey,
            i: number,
          ): AutoMovieEngineMotionKeyCurve.IVectorKey => {
            const angles: readonly [number, number, number] = shape.joints[
              bone
            ] ?? [0, 0, 0];
            return {
              type: i === 0 || i === shapes.length - 1 ? "stop" : "pass",
              time: shape.time,
              value: { x: angles[0], y: angles[1], z: angles[2] },
            };
          },
        ),
      }),
  );
}
