import { AutoMovieArchetypeBuilder } from "../../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../../core/AutoMovieArchetypeDrawSession";

import type { Affordance } from "./Affordance";
import type { Kind } from "./Kind";
import type { IParams } from "./IParams";
import type { IPrepareResult } from "./IPrepareResult";
import type { Dimension } from "./Dimension";
import { UNITS } from "./UNITS";
import { BANDS } from "./BANDS";
import type { Model } from "./Model";
import { MODELS } from "./MODELS";
import type { Figures } from "./Figures";

/**
 * Admit the selected tool's settings and prepare its geometry.
 *
 * @param kind Saved selector for the applicable bands and model tables.
 * @param params Optional ID, compatible fixed values and table-knife model.
 * @param seed Numeric seed for omitted measurements and model choice.
 * @returns The admitted dimensions and a builder from the same draw.
 * @throws {AutoMovieArchetypeRefusal} If a model or fixed setting is
 *   inadmissible.
 */
export function prepare<Id extends Affordance>(
  kind: Kind,
  params: Omit<IParams, "kind">,
  seed?: number,
): IPrepareResult<Id> {
  const draw: AutoMovieArchetypeDrawSession<Dimension> =
    new AutoMovieArchetypeDrawSession<Dimension>("tool", UNITS, seed, params);
  const drawn: Partial<Record<Dimension, number>> = draw.dimensions(
    BANDS[kind],
    BANDS,
  );
  // A table knife is one of the two read knives whole.
  const model: IPrepareModel = draw.model<Model>(
    "model",
    params.model,
    MODELS[kind],
  );
  const d: Partial<Record<Dimension, number>> = {
    ...drawn,
    ...model.figures,
  };
  const builder: AutoMovieArchetypeBuilder<Id, Dimension> =
    new AutoMovieArchetypeBuilder({
      material: "composite",
      acoustic: "metal",
      id: params.id,
      name: kind,
      draw,
    });
  return { builder, d };
}

interface IPrepareModel {
  name: Model | undefined;
  figures: Figures;
}
