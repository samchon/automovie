import type {
  IAutoMovieMesh,
  IAutoMovieModelOutput,
  IAutoMovieModelOutputScale,
  IAutoMovieModelPart,
} from "@automovie/interface";

import { withScaleTargets } from "./withScaleTargets";

/** Read each scale output once for all the parts in this declaration. */
export function prepareScaleTargets(
  outputs: readonly IAutoMovieModelOutput[],
): (part: IAutoMovieModelPart) => IAutoMovieModelPart {
  const scales = new Map<string, Map<IAutoMovieModelOutputScale["axis"], Map<string, number>>>();
  for (const { channel, factor, to } of outputs) {
    if (to.type !== "scale") continue;
    let axes = scales.get(to.part);
    if (!axes) scales.set(to.part, axes = new Map());
    let factors = axes.get(to.axis);
    if (!factors) axes.set(to.axis, factors = new Map());
    // Several entries of one channel add up.
    factors.set(channel, (factors.get(channel) ?? 0) + factor);
  }
  return (part) => {
    const axes = scales.get(part.id);
    if (!axes || part.attachedBone !== null || part.geometry.type !== "mesh") return part;
    const { mesh }: { readonly mesh: IAutoMovieMesh } = part.geometry;
    if (mesh.skin === null) return part;
    return {
      ...part,
      geometry: { ...part.geometry, mesh: withScaleTargets(part.id, mesh, axes) },
    };
  };
}
