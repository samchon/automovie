import { AutoMovieArchetypeBuilder } from "../../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../../core/AutoMovieArchetypeDrawSession";

import type { Affordance } from "./Affordance";
import type { Kind } from "./Kind";
import type { IParams } from "./IParams";
import type { IPrepareResult } from "./IPrepareResult";
import type { Dimension } from "./Dimension";
import { UNITS } from "./UNITS";
import { BANDS } from "./BANDS";

/**
 * Admit the dimensions for one saved wearable shape.
 *
 * @param kind Selector for the applicable measurement record.
 * @param params Optional ID and finite fixed values accepted by that record.
 * @param seed Numeric seed or undefined for the original band defaults.
 * @returns The four admitted dimensions and a builder using the same draw.
 * @throws {AutoMovieArchetypeRefusal} If a fixed value is inadmissible.
 */
export function prepare<Id extends Affordance>(
  kind: Kind,
  params: Omit<IParams, "kind">,
  seed?: number,
): IPrepareResult<Id> {
  const draw: AutoMovieArchetypeDrawSession<Dimension> =
    new AutoMovieArchetypeDrawSession<Dimension>(
      "wearable",
      UNITS,
      seed,
      params,
    );
  const d: Record<Dimension, number> = draw.dimensions(BANDS[kind]);
  const builder: AutoMovieArchetypeBuilder<Id, Dimension> =
    new AutoMovieArchetypeBuilder({
      material: "composite",
      acoustic: "plastic",
      id: params.id,
      name: kind,
      draw,
    });
  return { builder, d };
}
