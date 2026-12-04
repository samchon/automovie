import { AutoMovieArchetypeBuilder } from "../../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeStorage } from "../../../furniture/AutoMovieArchetypeStorage";
import { STORAGE_MODELS } from "../../../furniture/constants/STORAGE_MODELS";
import { StorageRecipe } from "../StorageRecipe";

import type { IDrawn } from "./IDrawn";
import type { Builder } from "./Builder";
import { NAMES } from "./NAMES";

/**
 * Pick the recorded hinge or slide model and use its figures in the saved
 * dimension stream.
 */
export function draw<Id extends AutoMovieArchetypeStorage.Affordance>(
  kind: AutoMovieArchetypeStorage.Kind,
  params: Omit<AutoMovieArchetypeStorage.IParams, "kind">,
  seed?: number,
): IDrawn<Id> {
  const session: AutoMovieArchetypeDrawSession<AutoMovieArchetypeStorage.Dimension> =
    new AutoMovieArchetypeDrawSession<AutoMovieArchetypeStorage.Dimension>(
      "storage",
      StorageRecipe.UNITS,
      seed,
      params,
    );
  const model: Readonly<
    Partial<Record<AutoMovieArchetypeStorage.Dimension, number>>
  > = session.model<AutoMovieArchetypeStorage.Model>(
    "model",
    params.model,
    STORAGE_MODELS[kind],
  ).figures;
  const d: Partial<Record<AutoMovieArchetypeStorage.Dimension, number>> = {
    ...session.dimensions(StorageRecipe.BANDS[kind], StorageRecipe.BANDS),
    ...model,
  };
  const builder: Builder<Id> = new AutoMovieArchetypeBuilder({
    material: "composite",
    acoustic: kind === "filingCabinet" || kind === "locker" ? "metal" : "wood",
    id: params.id,
    name: NAMES[kind],
    draw: session,
  });
  return { builder, d };
}
