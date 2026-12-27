import {
  AutoMovieGeometrySkinning,
  AutoMovieGeometryRigPoseOperations as RigPose,
} from "@automovie/geometry";
import type {
  IAutoMovieMesh,
  IAutoMovieModel,
  IAutoMovieRigPose,
} from "@automovie/interface";

import { prepareAdmitHumanSkinPose } from "../skin-rig/prepareAdmitHumanSkinPose";
import type { IDressingWearer } from "./IDressingWearer";

/**
 * Prepare to hang the clothes of a wearer on its skin, so that both follow one rig.
 *
 * @param model The skin that is drawn.
 * @param positions Where its vertices lay while it was dressed.
 * @param stance The pose in which it was dressed.
 * @returns `null` where the model has no skin on a rig, so that nothing carries the clothes.
 */
export function prepareDressingWearer(
  model: IAutoMovieModel,
  positions: ArrayLike<number>,
  stance: readonly IAutoMovieRigPose.IValue[] = [],
): IDressingWearer | null {
  const skin: IAutoMovieMesh | undefined = model.parts.flatMap(
    ({ id, geometry }) =>
      id === "body" && geometry.type === "mesh" ? [geometry.mesh] : [],
  )[0];
  if (!model.rig || !skin?.skin || skin.positions.length !== positions.length)
    return null;
  if (!stance.length)
    return { model, hang: AutoMovieGeometrySkinning.prepareHanging(skin) };
  const poser: RigPose.IPreparedRigPoser = RigPose.prepareRigPoser(model.rig);
  const { frames } = prepareAdmitHumanSkinPose(poser).admit({ root: null, values: stance }).place();
  return {
    model,
    hang: AutoMovieGeometrySkinning.prepareHanging(skin, {
      rest: RigPose.linkBones(poser.rig, poser.rest.frames),
      bones: RigPose.linkBones(poser.rig, frames),
      positions,
    }),
  };
}
