import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeLight } from "../../props/AutoMovieArchetypeLight";
import { LIGHT_BANDS } from "./LIGHT_BANDS";
import { LIGHT_UNITS } from "./LIGHT_UNITS";

import type { IPracticalLightConstructionDrawn } from "./IPracticalLightConstructionDrawn";
import type { PracticalLightConstructionBuilder } from "./PracticalLightConstructionBuilder";
import { PRACTICAL_LIGHT_CONSTRUCTION_NAMES } from "./PRACTICAL_LIGHT_CONSTRUCTION_NAMES";

/**
 * Open the saved draw stream for the light's particular body and mounting form.
 */
export function drawPracticalLightConstruction<Id extends AutoMovieArchetypeLight.Affordance>(
  kind: AutoMovieArchetypeLight.Kind,
  params: Omit<AutoMovieArchetypeLight.IParams, "kind">,
  seed?: number,
): IPracticalLightConstructionDrawn<Id> {
  const session: AutoMovieArchetypeDrawSession<AutoMovieArchetypeLight.Dimension> =
    new AutoMovieArchetypeDrawSession<AutoMovieArchetypeLight.Dimension>(
      "light",
      LIGHT_UNITS,
      seed,
      params,
    );
  const d: Partial<Record<AutoMovieArchetypeLight.Dimension, number>> =
    session.dimensions(LIGHT_BANDS[kind], LIGHT_BANDS);
  const builder: PracticalLightConstructionBuilder<Id> = new AutoMovieArchetypeBuilder({
    material: kind === "candle" ? "wax" : "composite",
    acoustic:
      kind === "fireTorch" ? "wood" : kind === "candle" ? "soft" : "metal",
    id: params.id,
    name: PRACTICAL_LIGHT_CONSTRUCTION_NAMES[kind],
    draw: session,
  });
  return { builder, d };
}
