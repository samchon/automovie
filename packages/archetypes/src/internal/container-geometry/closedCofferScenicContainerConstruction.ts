import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { ICreateScenicContainerParams } from "./ICreateScenicContainerParams";
import type { CreateScenicContainerDimension } from "./CreateScenicContainerDimension";

import { coffer } from "./coffer";
import { drawScenicContainerConstruction } from "./drawScenicContainerConstruction";

/**
 * Build a closed plank coffer with a stacking footprint on its lid.
 */
export function closedCofferScenicContainerConstruction(
  params: Omit<ICreateScenicContainerParams, "kind">,
  seed?: number,
): AutoMovieArchetype<"top", CreateScenicContainerDimension> {
  const { builder, dimensions }: ReturnType<typeof drawScenicContainerConstruction<"top">> = drawScenicContainerConstruction<"top">(
    "plankCoffer",
    params,
    seed,
  );
  const {
    width,
    depth,
    height,
    mass,
  }: Record<CreateScenicContainerDimension, number> = dimensions;
  coffer(builder, width, depth, height);
  return builder.build(mass);
}
