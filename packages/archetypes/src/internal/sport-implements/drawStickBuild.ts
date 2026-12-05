import "@automovie/engine";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeStick } from "../../sport/AutoMovieArchetypeStick";

import type { IStickBuildDrawResult } from "./IStickBuildDrawResult";
import { STICK_BUILD_UNITS } from "./STICK_BUILD_UNITS";
import { STICK_BUILD_BANDS } from "./STICK_BUILD_BANDS";

/**
 * Draw a stick profile in its original seed domain and prepare its builder.
 */
export function drawStickBuild<Id extends AutoMovieArchetypeStick.Affordance>(
  kind: AutoMovieArchetypeStick.Kind,
  params: Readonly<Omit<AutoMovieArchetypeStick.IParams, "kind">>,
  seed: number | undefined,
): IStickBuildDrawResult<Id> {
  const drawStickBuild: AutoMovieArchetypeDrawSession<AutoMovieArchetypeStick.Dimension> =
    new AutoMovieArchetypeDrawSession("stick", STICK_BUILD_UNITS, seed, params);
  const d: Partial<Record<AutoMovieArchetypeStick.Dimension, number>> =
    drawStickBuild.dimensions(STICK_BUILD_BANDS[kind], STICK_BUILD_BANDS);
  const builder: AutoMovieArchetypeBuilder<
    Id,
    AutoMovieArchetypeStick.Dimension
  > = new AutoMovieArchetypeBuilder({
    material: "composite",
    acoustic: kind === "lacrosse" ? "metal" : "wood",
    id: params.id,
    name: NAMES[kind],
    draw: drawStickBuild,
  });
  return { builder, d };
}

/**
 * The readable name of each kind.
 */
const NAMES: Readonly<Record<AutoMovieArchetypeStick.Kind, string>> = {
  iceHockey: "ice hockey stick",
  fieldHockey: "field hockey stick",
  lacrosse: "lacrosse crosse",
  cricketBat: "cricket bat",
};
