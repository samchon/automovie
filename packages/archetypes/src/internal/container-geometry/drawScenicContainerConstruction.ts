import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import { ScenicContainerRecipe } from "./ScenicContainerRecipe";
import type { ICreateScenicContainerParams } from "./ICreateScenicContainerParams";
import type { CreateScenicContainerDimension } from "./CreateScenicContainerDimension";
import type { CreateScenicContainerKind } from "./CreateScenicContainerKind";

import type { ScenicContainerConstructionDrawContact } from "./ScenicContainerConstructionDrawContact";
import type { IScenicContainerConstructionDrawResult } from "./IScenicContainerConstructionDrawResult";
import type { ScenicContainerConstructionBuilder } from "./ScenicContainerConstructionBuilder";
import { SCENIC_CONTAINER_CONSTRUCTION_NAMES } from "./SCENIC_CONTAINER_CONSTRUCTION_NAMES";

/**
 * Draw the four dimensions for the selected shape before building its solids.
 */
export function drawScenicContainerConstruction<Id extends ScenicContainerConstructionDrawContact>(
  kind: CreateScenicContainerKind,
  params: Omit<ICreateScenicContainerParams, "kind">,
  seed?: number,
): IScenicContainerConstructionDrawResult<Id> {
  const session: AutoMovieArchetypeDrawSession<CreateScenicContainerDimension> =
    new AutoMovieArchetypeDrawSession(
      "scenicContainer",
      ScenicContainerRecipe.UNITS,
      seed,
      params,
    );
  const dimensions: Record<CreateScenicContainerDimension, number> =
    session.dimensions(ScenicContainerRecipe.BANDS[kind]);
  const builder: ScenicContainerConstructionBuilder<Id> = new AutoMovieArchetypeBuilder({
    material: "composite",
    acoustic:
      kind === "moldedCrate" || kind === "cargoPod" ? "plastic" : "wood",
    id: params.id,
    name: SCENIC_CONTAINER_CONSTRUCTION_NAMES[kind],
    draw: session,
  });

  return { builder, dimensions };
}
