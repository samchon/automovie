import { AutoMovieArchetypeBuilder } from "../../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../../core/AutoMovieArchetypeDrawSession";

import type { Kind } from "./Kind";
import type { IParams } from "./IParams";
import type { IDrawResult } from "./IDrawResult";
import type { Dimension } from "./Dimension";
import { UNITS } from "./UNITS";
import { BANDS } from "./BANDS";
import type { Figures } from "./Figures";
import type { Model } from "./Model";
import { MODELS } from "./MODELS";

/**
 * Admit the selected device's settings and prepare a geometry builder.
 *
 * @param kind Saved device kind whose bands and catalogue apply.
 * @param name Displayed name for the model.
 * @param params Optional scene ID and the selected kind's applicable
 *   settings.
 * @param seed Numeric seed or undefined for band midpoints and first model.
 * @returns Complete size and the builder carrying dimension provenance.
 * @throws {AutoMovieArchetypeRefusal} If a dimension or model is
 *   inadmissible.
 */
export function draw<Id extends string>(
  kind: Kind,
  name: string,
  params: Omit<IParams, "kind">,
  seed: number | undefined,
): IDrawResult<Id> {
  const draw: AutoMovieArchetypeDrawSession<Dimension> =
    new AutoMovieArchetypeDrawSession<Dimension>(
      "device",
      UNITS,
      seed,
      params,
    );
  const drawn: Partial<Record<Dimension, number>> = draw.dimensions(
    BANDS[kind],
    BANDS,
  );
  const figures: Figures = draw.model<Model>(
    "model",
    params.model,
    MODELS[kind],
  ).figures;
  const size: Partial<Record<Dimension, number>> = { ...drawn, ...figures };
  return {
    builder: new AutoMovieArchetypeBuilder<Id, Dimension>({
      material: "composite",
      acoustic: "plastic",
      id: params.id,
      name,
      draw,
    }),
    size: {
      width: size.width!,
      height: size.height!,
      thickness: size.thickness!,
      mass: size.mass!,
    },
  };
}
