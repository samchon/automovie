import { AutoMovieArchetypeBuilder } from "../../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../../core/AutoMovieArchetypeDrawSession";
import type { IAutoMovieArchetypeBand } from "../../../core/IAutoMovieArchetypeBand";

import type { Affordance } from "./Affordance";
import type { Kind } from "./Kind";
import type { IParams } from "./IParams";
import type { IPrepareResult } from "./IPrepareResult";
import type { Dimension } from "./Dimension";
import { UNITS } from "./UNITS";
import type { Model } from "./Model";
import { MODELS } from "./MODELS";
import { TUBE_LENGTHS } from "./TUBE_LENGTHS";
import { BANDS } from "./BANDS";
import type { Figures } from "./Figures";

/**
 * Admit one personal-care record and return its ready geometry builder.
 *
 * The tube model sets width and selects a compatible length band. A razor
 * model specifies its length and mass together.
 *
 * @param kind Selector whose measurement tables apply.
 * @param params Optional ID, applicable finite measurements and model.
 * @param seed Numeric seed for omitted values and model choice.
 * @returns A builder carrying the same provenance as the returned
 *   measurements.
 * @throws {AutoMovieArchetypeRefusal} If a model or fixed value is
 *   inadmissible.
 */
export function prepare<Id extends Affordance>(
  kind: Kind,
  params: Omit<IParams, "kind">,
  seed?: number,
): IPrepareResult<Id> {
  const draw: AutoMovieArchetypeDrawSession<Dimension> =
    new AutoMovieArchetypeDrawSession<Dimension>(
      "careItem",
      UNITS,
      seed,
      params,
    );
  // A tube is one of Alltub's diameters, its length drawn in that diameter's own range; a razor one of the two razors read, whole.
  const model: IPrepareModel = draw.model<Model>(
    "model",
    params.model,
    MODELS[kind],
  );
  // The model's own range bands its length, so the author's length is checked in it.
  const range: IAutoMovieArchetypeBand | undefined =
    model.name === undefined ? undefined : TUBE_LENGTHS[model.name];
  const d: Partial<Record<Dimension, number>> = {
    ...draw.dimensions(
      range === undefined ? BANDS[kind] : { ...BANDS[kind], length: range },
      BANDS,
    ),
    ...model.figures,
  };
  const builder: AutoMovieArchetypeBuilder<Id, Dimension> =
    new AutoMovieArchetypeBuilder({
      material: "composite",
      acoustic: kind === "tissue" ? "soft" : "plastic",
      id: params.id,
      name: NAMES[kind],
      draw,
    });
  return { builder, d };
}

interface IPrepareModel {
  name: Model | undefined;
  figures: Figures;
}

/*
 * The readable name of each kind.
 */
const NAMES: Readonly<Record<Kind, string>> = {
  tissue: "tissue",
  comb: "comb",
  toothbrush: "toothbrush",
  tube: "cream tube",
  razor: "razor",
  lipstick: "lipstick",
};
