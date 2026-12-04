import { AutoMovieArchetypeBuilder } from "../../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../../core/AutoMovieArchetypeDrawSession";
import { ScenicContainerRecipe } from "../ScenicContainerRecipe";
import type { IParams, Dimension, Kind } from "../createScenicContainer";

import type { DrawContact } from "./DrawContact";
import type { IDrawResult } from "./IDrawResult";
import type { Builder } from "./Builder";
import { NAMES } from "./NAMES";

/**
 * Draw the four dimensions for the selected shape before building its solids.
 */
export function draw<Id extends DrawContact>(
  kind: Kind,
  params: Omit<IParams, "kind">,
  seed?: number,
): IDrawResult<Id> {
  const session: AutoMovieArchetypeDrawSession<Dimension> =
    new AutoMovieArchetypeDrawSession(
      "scenicContainer",
      ScenicContainerRecipe.UNITS,
      seed,
      params,
    );
  const dimensions: Record<Dimension, number> =
    session.dimensions(ScenicContainerRecipe.BANDS[kind]);
  const builder: Builder<Id> = new AutoMovieArchetypeBuilder({
    material: "composite",
    acoustic:
      kind === "moldedCrate" || kind === "cargoPod" ? "plastic" : "wood",
    id: params.id,
    name: NAMES[kind],
    draw: session,
  });

  return { builder, dimensions };
}
