import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { ICreateScenicContainerParams } from "./ICreateScenicContainerParams";
import type { CreateScenicContainerDimension } from "./CreateScenicContainerDimension";

import { crate } from "./crate";
import { drawScenicContainerConstruction } from "./drawScenicContainerConstruction";

/**
 * Build an open molded crate with a stacking footprint inside the rim.
 */
export function openCrateScenicContainerConstruction(
  params: Omit<ICreateScenicContainerParams, "kind">,
  seed?: number,
): AutoMovieArchetype<"inside", CreateScenicContainerDimension> {
  const { builder, dimensions }: ReturnType<typeof drawScenicContainerConstruction<"inside">> =
    drawScenicContainerConstruction<"inside">("moldedCrate", params, seed);
  const {
    width,
    depth,
    height,
    mass,
  }: Record<CreateScenicContainerDimension, number> = dimensions;
  crate(builder, width, depth, height);
  return builder.build(mass);
}
