import type {
  IAutoMovieModelDraw,
  IAutoMovieModelOption,
} from "@automovie/interface";

import type { AutoMovieArchetypeStick } from "../../models/sport/equipment/AutoMovieArchetypeStick";
import { STICK_BUILD_BANDS } from "./STICK_BUILD_BANDS";
import { STICK_BUILD_UNITS } from "./STICK_BUILD_UNITS";

/**
 * The dimensions of a sport stick. Every kind is offered, so a dimension only
 * another kind has is refused.
 */
export function drawStick(
  kind: AutoMovieArchetypeStick.Kind,
  params: Readonly<
    Partial<Record<AutoMovieArchetypeStick.Dimension, number>>
  >,
  seed: number | undefined,
): IAutoMovieModelDraw<AutoMovieArchetypeStick.Dimension> {
  return {
    family: "stick",
    units: STICK_BUILD_UNITS,
    seed,
    limits: {
      mass: { unit: "kg", minimum: 0, open: "minimum", maximum: kind === "fieldHockey" ? 0.737 : null, required: true, source: kind === "fieldHockey" ? "FIH Rules of Hockey, stick weight up to 737 g" : "Measured stick mass" },
    },
    fixed: params,
    choices: {
      kind: {
        value: kind,
        options: Object.fromEntries(
          Object.entries(STICK_BUILD_BANDS).map(
            ([name, bands]): [
              string,
              IAutoMovieModelOption<AutoMovieArchetypeStick.Dimension>,
            ] => [name, name === "lacrosse" ? {
              bands,
              limits: {
                depth: { unit: "m", required: true, minimum: 0, open: "minimum", maximum: null, source: "Measured crosse shaft diameter" },
              },
            } : { bands }],
          ),
        ),
      },
    },
  };
}
