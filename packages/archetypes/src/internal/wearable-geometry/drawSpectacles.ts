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
  { style, ...params }: AutoMovieArchetypeSpectacles.IParams,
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
        // A rim's half width is a quarter of these; the lens takes one
        // thickness off it and cuts its corners by another.
        terms: { width: 1, bridge: -1, thickness: -8 },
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
      {
        terms: { height: 1, templeHeight: -1, thickness: -0.5 },
        minimum: 0,
        reason: "The hinge stands within the front.",
      },
      {
        terms: { templeBend: 1, thickness: -1.5 },
        minimum: 0,
        reason: "The temple runs back from its hinge before it bends.",
      },
      {
        terms: { templeBend: 1, templeHold: -1 },
        minimum: 0,
        reason: "A hand takes the temple before its bend.",
      },
      {
        terms: { depth: 1, templeBend: -1 },
        minimum: 0,
        reason: "The temple bends before its tip.",
      },
    ],
  };
}
