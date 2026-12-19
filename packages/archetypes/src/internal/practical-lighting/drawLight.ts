import type { IAutoMovieModelDraw } from "@automovie/interface";

import type { AutoMovieArchetypeLight } from "../../models/props/household/AutoMovieArchetypeLight";
import { LIGHT_BANDS } from "./LIGHT_BANDS";
import { LIGHT_UNITS } from "./LIGHT_UNITS";

/** The dimensions of a practical light. */
export function drawLight(
  kind: AutoMovieArchetypeLight.Kind,
  params: Readonly<Partial<Record<AutoMovieArchetypeLight.Dimension, number>>>,
  seed: number | undefined,
): IAutoMovieModelDraw<
  AutoMovieArchetypeLight.Dimension,
  { kind: AutoMovieArchetypeLight.Kind }
> {
  return {
    family: "light",
    units: LIGHT_UNITS,
    seed,
    fixed: params,
    choices: {
      kind: {
        value: kind,
        options: {
          candle: { bands: LIGHT_BANDS.candle },
          fireTorch: { bands: LIGHT_BANDS.fireTorch },
          pendant: { bands: LIGHT_BANDS.pendant },
          tableLamp: { bands: LIGHT_BANDS.tableLamp },
          floorLamp: { bands: LIGHT_BANDS.floorLamp },
          lantern: { bands: LIGHT_BANDS.lantern },
        },
      },
    },
  };
}
