import type {
  IAutoMovieMesh,
  IAutoMovieModelOutput,
  IAutoMovieModelOutputScale,
  IAutoMovieModelPart,
} from "@automovie/interface";

import { withScaleTargets } from "./withScaleTargets";

/**
 * Give a skinned part a morph target for each of its axes along which an output of the
 * model scales it.
 *
 * The joints alone place a skin, so the scale of its node changes nothing. A scale by
 * `1 + w` moves the rest place of every vertex by `w` times its coordinate along the axis,
 * which is a morph target without any error. The normal turns by the first order of `w`.
 * Such a target reaches the contacts, the shadows and the bounds of the skin by the way
 * that every other one takes. A part without such an output comes back as it is.
 */
export function addSkinScaleTargets(
  part: IAutoMovieModelPart,
  outputs: readonly IAutoMovieModelOutput[],
): IAutoMovieModelPart {
  if (part.attachedBone !== null || part.geometry.type !== "mesh") return part;
  const { mesh }: { readonly mesh: IAutoMovieMesh } = part.geometry;
  if (mesh.skin === null) return part;
  type Axis = IAutoMovieModelOutputScale["axis"];
  const axes: ReadonlySet<Axis> = new Set(
    outputs.flatMap(({ to }): readonly Axis[] =>
      to.type === "scale" && to.part === part.id ? [to.axis] : [],
    ),
  );
  if (!axes.size) return part;
  return {
    ...part,
    geometry: {
      ...part.geometry,
      mesh: withScaleTargets(part.id, mesh, axes),
    },
  };
}
