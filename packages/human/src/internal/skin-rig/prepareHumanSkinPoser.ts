import { AutoMovieGeometryRigPoseOperations as RigPose } from "@automovie/geometry";
import type {
  IAutoMovieResolvedBone,
  IAutoMovieRigPose,
  IAutoMovieSkinRig,
} from "@automovie/interface";

import type { IHumanPlacedRig } from "./IHumanPlacedRig";
import type { IHumanSkinPoser } from "./IHumanSkinPoser";

/** Prepare the rig of a skin for the poses at which its shapes are made. */
export function prepareHumanSkinPoser(rig: IAutoMovieSkinRig): IHumanSkinPoser {
  const poser: RigPose.IRigPoser = RigPose.prepareRigPoser(rig);
  const bonesOf = (
    { frames }: RigPose.IPosedRig,
  ): readonly IAutoMovieResolvedBone[] =>
    RigPose.linkBones(poser.rig, frames);
  return {
    poser,
    rest: bonesOf(poser.rest),
    place: (values: readonly IAutoMovieRigPose.IValue[]): IHumanPlacedRig => {
      const posed: RigPose.IPosedRig = poser.pose({ root: null, values });
      return { posed, bones: bonesOf(posed) };
    },
  };
}
