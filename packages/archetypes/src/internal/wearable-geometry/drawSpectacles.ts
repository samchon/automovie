import type { IAutoMovieModelDraw } from "@automovie/interface";

import type { AutoMovieArchetypeSpectacles } from "../../models/props/equipment/AutoMovieArchetypeSpectacles";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import type { WornPropDrawDimension } from "./WornPropDrawDimension";
import { drawWearable } from "./drawWearable";

/** A full-height lens fills the front inside its rim. */
const FULL = {
  laws: {
    lensHeight: difference<WornPropDrawDimension>(
      difference(quantity("height"), quantity("thickness")),
      quantity("thickness"),
    ),
  },
} as const;

/**
 * The dimensions of spectacles: those every worn prop shares, with the lens
 * height that follows from the style.
 */
export function drawSpectacles(
  params: AutoMovieArchetypeSpectacles.IParams,
  style: AutoMovieArchetypeSpectacles.Style,
  seed: number | undefined,
): IAutoMovieModelDraw<WornPropDrawDimension> {
  const shared = drawWearable("spectacles", params, seed);
  return {
    ...shared,
    choices: {
      ...shared.choices,
      style: {
        value: style,
        options: {
          eyeglasses: FULL,
          sunglasses: FULL,
          reading: {
            limits: {
              lensHeight: {
                required: true,
                minimum: 0,
                maximum: "height",
                open: "both",
                unit: "m",
                source: "Reading lenses are lower than the front.",
              },
            },
          },
        },
      },
    },
    constraints: [
      {
        terms: { width: 1, bridge: -1, thickness: -6 },
        minimum: 0,
        reason: "A rim and a lens fit on either side of the bridge.",
      },
      {
        terms: { height: 1, lensHeight: -1, thickness: -2 },
        minimum: 0,
        reason: "The rims border the lens above and below.",
      },
      {
        terms: { lensHeight: 1, thickness: -2 },
        minimum: 0,
        reason: "The lens leaves room for its cut corners.",
      },
    ],
  };
}
