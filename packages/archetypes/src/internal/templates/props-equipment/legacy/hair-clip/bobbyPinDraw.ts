import type { IAutoMovieModelDraw } from "@automovie/interface";

import type { AutoMovieArchetypeHairClip } from "../../../../../templates/props/AutoMovieArchetypeHairClip";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { HAIR_CLIP_UNITS } from "./HAIR_CLIP_UNITS";

type Dimension = AutoMovieArchetypeHairClip.Dimension;

/** The crimped prong must clear both the bend and the straight prong. */
export function bobbyPinDraw(crimps: readonly AutoMovieArchetypeHairClip.ICrimp[]) {
  return {
    family: "hairClip",
    units: HAIR_CLIP_UNITS,
    // Estimates, which stand until the author states the sizes.
    laws: {
      crimp: scaled(0.3, quantity<Dimension>("width")),
    },
    limits: authoredLimits<Dimension>(HAIR_CLIP_UNITS, {
      crimp: "A crimp stands in from its prong.",
    }),
    constraints: [
      {
        terms: { length: crimps[0]?.along ?? 1, width: -0.5 },
        minimum: 0,
        reason: "The prongs run on past the bend.",
      },
      {
        terms: { width: 1, thickness: -2 },
        minimum: 0,
        reason: "The bend leaves room for hair between the prongs.",
      },
      {
        terms: { width: 1, crimp: -1, thickness: -1 },
        minimum: 0,
        reason: "A crimp stays off the straight prong.",
      },
    ],
  } satisfies IAutoMovieModelDraw<Dimension>;
}
