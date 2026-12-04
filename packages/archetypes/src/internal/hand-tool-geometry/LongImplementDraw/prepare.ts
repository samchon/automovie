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
 * Prepare an empty builder and the previously recorded longTool dimensions.
 * Parameter params: Fixed dimensions in metres or kilograms, an optional scene
 * ID, and a model where the saved recipe has one.
 * Parameter seed: The seed that draws the saved dimensions and model, or
 * undefined for the original defaults.
 * Parameter kind: The saved kind whose recipe is used.
 * Returns: The builder and dimensions the named producer reads.
 * When the model or a fixed parameter
 * lies outside its admitted recipe.
 */
export function prepare<Id extends Affordance>(
  kind: Kind,
  params: Omit<IParams, "kind">,
  seed?: number,
): IPrepareResult<Id> {
  const draw: AutoMovieArchetypeDrawSession<Dimension> =
    new AutoMovieArchetypeDrawSession<Dimension>(
      "longTool",
      UNITS,
      seed,
      params,
    );
  const drawn: Partial<Record<Dimension, number>> = draw.dimensions(
    BANDS[kind],
    BANDS,
  );
  // A fishing rod is one of Daiwa's Ninja X spinning rods whole.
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
      acoustic: "wood",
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
