import "@automovie/engine";
import { AutoMovieArchetypeBuilder } from "../../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeStick } from "../../../sport/AutoMovieArchetypeStick";

import type { IDrawResult } from "./IDrawResult";
import { UNITS } from "./UNITS";
import { BANDS } from "./BANDS";

/**
 * Draw a stick profile in its original seed domain and prepare its builder.
 */
export function draw<Id extends AutoMovieArchetypeStick.Affordance>(
  kind: AutoMovieArchetypeStick.Kind,
  params: Readonly<Omit<AutoMovieArchetypeStick.IParams, "kind">>,
  seed: number | undefined,
): IDrawResult<Id> {
  const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeStick.Dimension> =
    new AutoMovieArchetypeDrawSession("stick", UNITS, seed, params);
  const d: Partial<Record<AutoMovieArchetypeStick.Dimension, number>> =
    draw.dimensions(BANDS[kind], BANDS);
  const builder: AutoMovieArchetypeBuilder<
    Id,
    AutoMovieArchetypeStick.Dimension
  > = new AutoMovieArchetypeBuilder({
    material: "composite",
    acoustic: kind === "lacrosse" ? "metal" : "wood",
    id: params.id,
    name: NAMES[kind],
    draw,
  });
  return { builder, d };
}

/*
 * The readable name of each kind.
 */
const NAMES: Readonly<Record<AutoMovieArchetypeStick.Kind, string>> = {
  iceHockey: "ice hockey stick",
  fieldHockey: "field hockey stick",
  lacrosse: "lacrosse crosse",
  cricketBat: "cricket bat",
};
