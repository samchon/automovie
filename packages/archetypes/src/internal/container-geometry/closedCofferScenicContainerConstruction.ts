import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { requireStockArchetype } from "../seeded-parameters/requireStockArchetype";
import type { CreateScenicContainerDimension } from "./CreateScenicContainerDimension";
import type { ICreateScenicContainerParams } from "./ICreateScenicContainerParams";
import { coffer } from "./coffer";
import { drawScenicContainerConstruction } from "./drawScenicContainerConstruction";

/**
 * Build a closed plank coffer with a stacking footprint on its lid.
 */
export function closedCofferScenicContainerConstruction(
  params: Omit<ICreateScenicContainerParams, "kind">,
  seed?: number,
): AutoMovieArchetype.IConstruction<"top", CreateScenicContainerDimension> {
  const admitted = drawScenicContainerConstruction<"top">(
    "plankCoffer",
    params,
    seed,
  );
  if (!admitted.success) return { ...admitted, value: null };
  const { builder, dimensions } = requireStockArchetype(admitted);
  const {
    width,
    depth,
    height,
    mass,
  }: Record<CreateScenicContainerDimension, number> = dimensions;
  coffer(builder, width, depth, height);
  return { success: true, value: builder.build(mass) };
}
