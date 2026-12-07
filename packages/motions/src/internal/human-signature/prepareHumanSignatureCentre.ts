import { AutoMovieEngineKinematics } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanSignature,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanSignatureBones } from "./prepareHumanSignatureBones";

/**
 * The whole-body centre of mass of the performer, world metres, on the body's
 * own mass model (`body.massModel`, built once with the body).
 */
export function prepareHumanSignatureCentre(
  reader: IAutoMovieMotionHumanSignature.IReader,
): (t: number) => IAutoMovieVector3 {
  const bones: (t: number) => IAutoMovieResolvedBones = prepareHumanSignatureBones(
    reader,
  );
  const place: (bones: IAutoMovieResolvedBones) => IAutoMovieVector3 =
    AutoMovieEngineKinematics.prepareResolveAutoMovieCenterOfMassPlace(
      reader.body.massModel,
    );
  return (t: number): IAutoMovieVector3 => place(bones(t));
}
