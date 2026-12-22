import type { IAutoMovieModelDraw } from "@automovie/interface";

import type { AutoMovieArchetypeStick } from "../../models/sport/equipment/AutoMovieArchetypeStick";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { STICK_BUILD_BANDS } from "./STICK_BUILD_BANDS";
import { STICK_BUILD_UNITS } from "./STICK_BUILD_UNITS";

type Dimension = AutoMovieArchetypeStick.Dimension;

/**
 * The dimensions of a sport stick.
 *
 * Every kind is offered, so a dimension only another kind has is refused.
 */
export function drawStick(
  kind: AutoMovieArchetypeStick.Kind,
  params: Readonly<Partial<Record<Dimension, number>>>,
  seed: number | undefined,
): IAutoMovieModelDraw<Dimension> {
  const mass = authoredLimit<Dimension>("kg", "Weighed stick");
  return {
    family: "stick",
    units: STICK_BUILD_UNITS,
    seed,
    fixed: params,
    choices: {
      kind: {
        value: kind,
        options: {
          iceHockey: { bands: STICK_BUILD_BANDS.iceHockey, limits: { mass } },
          fieldHockey: {
            bands: STICK_BUILD_BANDS.fieldHockey,
            limits: {
              mass: {
                ...mass,
                maximum: 0.737,
                source: "FIH Rules of Hockey, stick weight up to 737 g",
              },
            },
          },
          lacrosse: {
            bands: STICK_BUILD_BANDS.lacrosse,
            limits: {
              mass,
              depth: authoredLimit("m", "Measured crosse shaft diameter"),
            },
          },
          cricketBat: {
            bands: STICK_BUILD_BANDS.cricketBat,
            limits: { mass },
            // The Laws let the handle take at most 52% of the bat's length.
            laws: { head: scaled(0.48, quantity<Dimension>("length")) },
          },
        },
      },
    },
  };
}
