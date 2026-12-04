import { AutoMovieArchetypeBuilder } from "../../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeClub } from "../../../weapons/AutoMovieArchetypeClub";

import type { DrawMaterial } from "./DrawMaterial";
import type { IDrawResult } from "./IDrawResult";
import { UNITS } from "./UNITS";
import { MODELS } from "./MODELS";
import { BANDS } from "./BANDS";

/**
 * Draw the bat or screen practice profile under its original club namespace.
 */
export function draw(
  kind: AutoMovieArchetypeClub.Kind,
  params: Readonly<Omit<AutoMovieArchetypeClub.IParams, "kind">>,
  seed: number | undefined,
  name: string,
  material: DrawMaterial,
): IDrawResult {
  const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeClub.Dimension> =
    new AutoMovieArchetypeDrawSession("club", UNITS, seed, params);
  const model: AutoMovieArchetypeDrawSession.IModel<
    AutoMovieArchetypeClub.Model,
    AutoMovieArchetypeClub.Dimension
  > = draw.model("model", params.model, MODELS[kind]);
  const d: Partial<Record<AutoMovieArchetypeClub.Dimension, number>> = {
    ...draw.dimensions(BANDS[kind], BANDS),
    ...model.figures,
  };
  const builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeClub.Affordance,
    AutoMovieArchetypeClub.Dimension
  > = new AutoMovieArchetypeBuilder({ material, id: params.id, name, draw });
  return { builder, d };
}
