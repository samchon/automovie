import "@automovie/engine";
import { AutoMovieArchetypeBuilder } from "../../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeGoal } from "../../../sport/AutoMovieArchetypeGoal";

import type { IDrawResult } from "./IDrawResult";
import { UNITS } from "./UNITS";
import { NETS } from "./NETS";
import { BANDS } from "./BANDS";
import { NAMES } from "./NAMES";

/**
 * Draw the supplied profile with its original goal seed and prepare a
 * builder.
 */
export function draw<Id extends AutoMovieArchetypeGoal.Affordance>(
  kind: AutoMovieArchetypeGoal.Kind,
  params: Readonly<Omit<AutoMovieArchetypeGoal.IParams, "kind">>,
  seed: number | undefined,
): IDrawResult<Id> {
  const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeGoal.Dimension> =
    new AutoMovieArchetypeDrawSession("goal", UNITS, seed, params);
  const net: AutoMovieArchetypeDrawSession.IModel<
    AutoMovieArchetypeGoal.Net,
    AutoMovieArchetypeGoal.Dimension
  > = draw.model("net", params.net, NETS[kind]);
  const d: Partial<Record<AutoMovieArchetypeGoal.Dimension, number>> = {
    ...draw.dimensions(BANDS[kind], BANDS),
    ...net.figures,
  };
  const builder: AutoMovieArchetypeBuilder<
    Id,
    AutoMovieArchetypeGoal.Dimension
  > = new AutoMovieArchetypeBuilder({
    material: "composite",
    acoustic: "metal",
    id: params.id,
    name:
      net.name === undefined ? NAMES[kind] : `${net.name}'s ${NAMES[kind]}`,
    draw,
  });
  return { builder, d };
}
