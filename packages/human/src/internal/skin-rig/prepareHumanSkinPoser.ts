import { AutoMovieGeometryRigPoseOperations } from "@automovie/geometry";
import type {
  IAutoMovieResolvedBone,
  IAutoMovieRigPose,
  IAutoMovieSkinRig,
} from "@automovie/interface";

import type { IHumanPlacedRig } from "./IHumanPlacedRig";
import type { IHumanSkinPoser } from "./IHumanSkinPoser";

/** Prepare the rig of a skin for the poses at which its shapes are made. */
export function prepareHumanSkinPoser(rig: IAutoMovieSkinRig): IHumanSkinPoser {
  const poser: AutoMovieGeometryRigPoseOperations.IRigPoser = AutoMovieGeometryRigPoseOperations.prepareRigPoser(rig);
  const bonesOf = (
    { frames }: AutoMovieGeometryRigPoseOperations.IPosedRig,
  ): readonly IAutoMovieResolvedBone[] =>
    AutoMovieGeometryRigPoseOperations.linkBones(poser.rig, frames);
  return {
    poser,
    rest: bonesOf(poser.rest),
    place: (values: readonly IAutoMovieRigPose.IValue[]): IHumanPlacedRig => {
      const posed: AutoMovieGeometryRigPoseOperations.IPosedRig = poser.pose({ root: null, values });
      return { posed, bones: bonesOf(posed) };
    },
  };
}
