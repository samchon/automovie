import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeStorage } from "../../furniture/AutoMovieArchetypeStorage";
import { STORAGE_MODELS } from "./STORAGE_MODELS";
import { STORAGE_BANDS } from "./STORAGE_BANDS";
import { STORAGE_UNITS } from "./STORAGE_UNITS";

import type { IStorageMechanismsDrawn } from "./IStorageMechanismsDrawn";
import type { StorageMechanismsBuilder } from "./StorageMechanismsBuilder";
import { STORAGE_MECHANISMS_NAMES } from "./STORAGE_MECHANISMS_NAMES";

/**
 * Pick the recorded hinge or slide model and use its figures in the saved
 * dimension stream.
 */
export function drawStorageMechanisms<Id extends AutoMovieArchetypeStorage.Affordance>(
  kind: AutoMovieArchetypeStorage.Kind,
  params: Omit<AutoMovieArchetypeStorage.IParams, "kind">,
  seed?: number,
): IStorageMechanismsDrawn<Id> {
  const session: AutoMovieArchetypeDrawSession<AutoMovieArchetypeStorage.Dimension> =
    new AutoMovieArchetypeDrawSession<AutoMovieArchetypeStorage.Dimension>(
      "storage",
      STORAGE_UNITS,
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
    ...session.dimensions(STORAGE_BANDS[kind], STORAGE_BANDS),
    ...model,
  };
  const builder: StorageMechanismsBuilder<Id> = new AutoMovieArchetypeBuilder({
    material: "composite",
    acoustic: kind === "filingCabinet" || kind === "locker" ? "metal" : "wood",
    id: params.id,
    name: STORAGE_MECHANISMS_NAMES[kind],
    draw: session,
  });
  return { builder, d };
}
