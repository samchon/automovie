import { AutoMovieCoreMotionKeyCurve } from "@automovie/core";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanPreparedJoint,
} from "@automovie/interface";

import { prepareHumanCurve } from "../prepared-tracks/prepareHumanCurve";
import { prepareHumanTrackBase } from "../prepared-tracks/prepareHumanTrackBase";
import type { IDigitKey } from "./IDigitKey";

/**
 * One joint track per digit bone the keyed shapes set, replacing the digits
 * beneath under the weight: the first and the last shape stops, the others
 * passes.
 */
export function digitTracks(
  shapes: readonly IDigitKey[],
  weight: readonly AutoMovieCoreMotionKeyCurve.IKey[],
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
  if (bones.length === 0) return [];
  const base: ReturnType<typeof prepareHumanTrackBase> =
    prepareHumanTrackBase({ ...window, weight });
  return bones.map(
    (bone: AutoMovieHumanoidBone): IAutoMovieMotionHumanPreparedJoint => ({
      ...base,
      type: "joint",
      bone,
      blend: "replace",
      angles: prepareHumanCurve({
        type: "vector",
        keys: shapes.map(
          (
            shape: IDigitKey,
            i: number,
          ): AutoMovieCoreMotionKeyCurve.IVectorKey => {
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
    }),
  );
}
