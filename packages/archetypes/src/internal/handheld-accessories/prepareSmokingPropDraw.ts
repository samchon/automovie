import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";

import type { SmokingPropDrawAffordance } from "./SmokingPropDrawAffordance";
import type { SmokingPropDrawKind } from "./SmokingPropDrawKind";
import type { ISmokingPropDrawParams } from "./ISmokingPropDrawParams";
import type { ISmokingPropDrawPrepareResult } from "./ISmokingPropDrawPrepareResult";
import type { SmokingPropDrawDimension } from "./SmokingPropDrawDimension";
import { SMOKING_PROP_DRAW_UNITS } from "./SMOKING_PROP_DRAW_UNITS";
import { SMOKING_PROP_DRAW_BANDS } from "./SMOKING_PROP_DRAW_BANDS";
import type { SmokingPropDrawModel } from "./SmokingPropDrawModel";
import { SMOKING_PROP_DRAW_MODELS } from "./SMOKING_PROP_DRAW_MODELS";
import type { SmokingPropDrawFigures } from "./SmokingPropDrawFigures";

/**
 * Prepare an empty builder and the previously recorded smoking dimensions.
 * Parameter params: Fixed dimensions in metres or kilograms, an optional scene
 * ID, and a model where the saved recipe has one.
 * Parameter seed: The seed that draws the saved dimensions and model, or
 * undefined for the original defaults.
 * Parameter kind: The saved kind whose recipe is used.
 * Returns: The builder and dimensions the named producer reads.
 * When the model or a fixed parameter
 * lies outside its admitted recipe.
 */
export function prepareSmokingPropDraw<Id extends SmokingPropDrawAffordance>(
  kind: SmokingPropDrawKind,
  params: Omit<ISmokingPropDrawParams, "kind">,
  seed?: number,
): ISmokingPropDrawPrepareResult<Id> {
  const draw: AutoMovieArchetypeDrawSession<SmokingPropDrawDimension> =
    new AutoMovieArchetypeDrawSession<SmokingPropDrawDimension>(
      "smoking",
      SMOKING_PROP_DRAW_UNITS,
      seed,
      params,
    );
  const drawn: Partial<Record<SmokingPropDrawDimension, number>> = draw.dimensions(
    SMOKING_PROP_DRAW_BANDS[kind],
    SMOKING_PROP_DRAW_BANDS,
  );
  // A lighter is one of BIC's two models whole.
  const model: IPrepareModel = draw.model<SmokingPropDrawModel>(
    "model",
    params.model,
    SMOKING_PROP_DRAW_MODELS[kind],
  );
  const d: Partial<Record<SmokingPropDrawDimension, number>> = {
    ...drawn,
    ...model.figures,
  };
  const builder: AutoMovieArchetypeBuilder<Id, SmokingPropDrawDimension> =
    new AutoMovieArchetypeBuilder({
      material: "composite",
      acoustic: "soft",
      id: params.id,
      name: model.name === undefined ? kind : ` ${model.name}`,
      draw,
    });
  return { builder, d };
}

interface IPrepareModel {
  name: SmokingPropDrawModel | undefined;
  figures: SmokingPropDrawFigures;
}
