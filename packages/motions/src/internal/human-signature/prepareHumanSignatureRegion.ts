import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreKinematics,
} from "@automovie/core";
import type {
  AutoMovieHumanoidRegion,
  IAutoMovieMotionHumanSignature,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanSignatureBones } from "./prepareHumanSignatureBones";

/** A region of the performer's body placed on their displayed bones. */
export function prepareHumanSignatureRegion(
  reader: IAutoMovieMotionHumanSignature.IRegion,
  name: AutoMovieHumanoidRegion,
): (t: number) => IAutoMovieVector3 {
  const bones: (t: number) => IAutoMovieResolvedBones = prepareHumanSignatureBones(
    reader,
  );
  const frame = reader.body.surfaces.regions[name];
  const index: number = AutoMovieCoreBoneIndex[frame.bone];
  const place: ReturnType<
    typeof AutoMovieCoreKinematics.prepareResolveAutoMovieHumanoidSurfacePlace
  > =
    AutoMovieCoreKinematics.prepareResolveAutoMovieHumanoidSurfacePlace(
      frame,
    );
  return (t: number): IAutoMovieVector3 => {
    const bone: IAutoMovieResolvedBone | undefined = bones(t)[index];
    if (bone === undefined) throw new Error(`No ${frame.bone}`);
    return place(bone).point;
  };
}
