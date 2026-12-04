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
 * Read the model's applicable band values and catalogue figures.
 *
 * @param kind Saved selector whose measurement record applies.
 * @param params Optional ID and fixed dimensions or clipboard model.
 * @param seed Numeric seed or undefined for the original defaults.
 * @returns The selected dimensions and a builder using their provenance.
 * @throws {AutoMovieArchetypeRefusal} If a setting or model is inadmissible.
 */
export function prepare<Id extends Affordance>(
  kind: Kind,
  params: Omit<IParams, "kind">,
  seed?: number,
): IPrepareResult<Id> {
  const draw: AutoMovieArchetypeDrawSession<Dimension> =
    new AutoMovieArchetypeDrawSession<Dimension>(
      "stationery",
      UNITS,
      seed,
      params,
    );
  const drawn: Partial<Record<Dimension, number>> = draw.dimensions(
    BANDS[kind],
    BANDS,
  );
  // A clipboard is one of Esselte's two models whole.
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
      material: kind === "paper" || kind === "map" ? "paper" : "composite",
      acoustic: kind === "paper" || kind === "map" ? "soft" : "plastic",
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
  book: "book",
  paper: "sheet of paper",
  pen: "pen",
  clipboard: "clipboard",
  map: "folded map",
};
