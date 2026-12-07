import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { CreateScenicContainerDimension } from "./CreateScenicContainerDimension";
import type { ICreateScenicContainerParams } from "./ICreateScenicContainerParams";
import type { ScenicContainerConstructionBasketsContact } from "./ScenicContainerConstructionBasketsContact";
import type { ScenicContainerConstructionBasketsKind } from "./ScenicContainerConstructionBasketsKind";
import { coilBasket } from "./coilBasket";
import { drawScenicContainerConstruction } from "./drawScenicContainerConstruction";
import { fishBasket } from "./fishBasket";

/**
 * Build a lidded coil basket or an open fish basket.
 */
export function basketsScenicContainerConstruction(
  kind: ScenicContainerConstructionBasketsKind,
  params: Omit<ICreateScenicContainerParams, "kind">,
  seed?: number,
): AutoMovieArchetype<ScenicContainerConstructionBasketsContact, CreateScenicContainerDimension> {
  const { builder, dimensions }: ReturnType<typeof drawScenicContainerConstruction<ScenicContainerConstructionBasketsContact>> =
    drawScenicContainerConstruction<ScenicContainerConstructionBasketsContact>(
      kind,
      params,
      seed,
    );
  const {
    width,
    depth,
    height,
    mass,
  }: Record<CreateScenicContainerDimension, number> = dimensions;
  if (kind === "coilBasket") coilBasket(builder, width, depth, height);
  else fishBasket(builder, width, depth, height);
  return builder.build(mass);
}
