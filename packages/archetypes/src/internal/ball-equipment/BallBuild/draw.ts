import type { AutoMovieAcousticMaterial } from "@automovie/interface";
import { AutoMovieArchetypeBuilder } from "../../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeBall } from "../../../sport/AutoMovieArchetypeBall";

import type { DrawMaterial } from "./DrawMaterial";
import type { IDrawResult } from "./IDrawResult";
import { UNITS } from "./UNITS";
import { BANDS } from "./BANDS";

/**
 * Draw the selected shape profile in the original ball seed namespace. A
 * composite ball declares the acoustic class it sounds as when struck.
 */
export function draw<Id extends AutoMovieArchetypeBall.Affordance>(
  kind: AutoMovieArchetypeBall.Kind,
  params: Readonly<Omit<AutoMovieArchetypeBall.IParams, "kind">>,
  seed: number | undefined,
  material: DrawMaterial,
  acoustic?: AutoMovieAcousticMaterial,
): IDrawResult<Id> {
  const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeBall.Dimension> =
    new AutoMovieArchetypeDrawSession("ball", UNITS, seed, params);
  const d: Partial<Record<AutoMovieArchetypeBall.Dimension, number>> =
    draw.dimensions(BANDS[kind], BANDS);
  const builder: AutoMovieArchetypeBuilder<
    Id,
    AutoMovieArchetypeBall.Dimension
  > = new AutoMovieArchetypeBuilder({
    material,
    acoustic,
    id: params.id,
    name: kind === "puck" ? "puck" : `${kind} ball`,
    draw,
  });
  return { builder, d };
}
