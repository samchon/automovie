import type {
  IAutoMovieModelOutput,
  IAutoMovieModelPart,
} from "@automovie/interface";

import { prepareScaleTargets } from "./prepareScaleTargets";

/**
 * Give a skinned part a morph target for each of its axes along which an output of the
 * model scales it.
 *
 * The joints alone place a skin, so the scale of its node changes nothing. A scale by
 * `1 + w` moves the rest place of every vertex by `w` times its coordinate along the axis,
 * which is a morph target without any error. The direction of the normal is exact too. Where all
 * three axes have weights of their own, that takes further targets, which move the normal by the
 * product of two channels, as `withScaleTargets` states.
 *
 * These targets reach the contacts, the shadows and the bounds of the skin by the way
 * that every other one takes. A part without such an output comes back as it is.
 */
export function addSkinScaleTargets(
  part: IAutoMovieModelPart,
  outputs: readonly IAutoMovieModelOutput[],
): IAutoMovieModelPart {
  if (part.attachedBone !== null || part.geometry.type !== "mesh" || part.geometry.mesh.skin === null)
    return part;
  return prepareScaleTargets(outputs)(part);
}
