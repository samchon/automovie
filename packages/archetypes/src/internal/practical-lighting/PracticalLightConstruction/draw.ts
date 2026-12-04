import { AutoMovieArchetypeBuilder } from "../../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeLight } from "../../../props/AutoMovieArchetypeLight";
import { LightRecipe } from "../LightRecipe";

import type { IDrawn } from "./IDrawn";
import type { Builder } from "./Builder";
import { NAMES } from "./NAMES";

/**
 * Open the saved draw stream for the light's particular body and mounting form.
 */
export function draw<Id extends AutoMovieArchetypeLight.Affordance>(
  kind: AutoMovieArchetypeLight.Kind,
  params: Omit<AutoMovieArchetypeLight.IParams, "kind">,
  seed?: number,
): IDrawn<Id> {
  const session: AutoMovieArchetypeDrawSession<AutoMovieArchetypeLight.Dimension> =
    new AutoMovieArchetypeDrawSession<AutoMovieArchetypeLight.Dimension>(
      "light",
      LightRecipe.UNITS,
      seed,
      params,
    );
  const d: Partial<Record<AutoMovieArchetypeLight.Dimension, number>> =
    session.dimensions(LightRecipe.BANDS[kind], LightRecipe.BANDS);
  const builder: Builder<Id> = new AutoMovieArchetypeBuilder({
    material: kind === "candle" ? "wax" : "composite",
    acoustic:
      kind === "fireTorch" ? "wood" : kind === "candle" ? "soft" : "metal",
    id: params.id,
    name: NAMES[kind],
    draw: session,
  });
  return { builder, d };
}
