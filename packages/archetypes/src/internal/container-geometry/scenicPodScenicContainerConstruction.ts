import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { ICreateScenicContainerParams } from "./ICreateScenicContainerParams";
import type { CreateScenicContainerDimension } from "./CreateScenicContainerDimension";

import { drawScenicContainerConstruction } from "./drawScenicContainerConstruction";
import { podScenicContainerConstruction } from "./podScenicContainerConstruction";

/**
 * Replay the scenic cargo pod with its cap stacking footprint.
 */
export function scenicPodScenicContainerConstruction(
  params: Omit<ICreateScenicContainerParams, "kind">,
  seed?: number,
): AutoMovieArchetype<"top", CreateScenicContainerDimension> {
  const { builder, dimensions }: ReturnType<typeof drawScenicContainerConstruction<"top">> = drawScenicContainerConstruction<"top">(
    "cargoPod",
    params,
    seed,
  );
  const {
    width,
    depth,
    height,
    mass,
  }: Record<CreateScenicContainerDimension, number> = dimensions;
  podScenicContainerConstruction(builder, width, depth, height);
  return builder.build(mass);
}
