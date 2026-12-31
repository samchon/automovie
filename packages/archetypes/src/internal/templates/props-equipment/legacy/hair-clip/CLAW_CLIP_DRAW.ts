import type { IAutoMovieModelDraw } from "@automovie/interface";

import type { AutoMovieArchetypeHairClip } from "../../../../../templates/props/AutoMovieArchetypeHairClip";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { HAIR_CLIP_UNITS } from "./HAIR_CLIP_UNITS";

type Dimension = AutoMovieArchetypeHairClip.Dimension;

/** Common wing proportions and hinge clearance for a claw clip. */
export const CLAW_CLIP_DRAW = {
  family: "hairClip",
  units: HAIR_CLIP_UNITS,
  // Estimates, which stand until the author states the sizes.
  laws: {
    ring: scaled(0.6, quantity<Dimension>("height")),
    wingWidth: scaled(0.6, quantity<Dimension>("depth")),
    wingSpread: scaled(0.25, quantity<Dimension>("width")),
  },
  limits: authoredLimits<Dimension>(HAIR_CLIP_UNITS, {
    ring: "The closed teeth make a ring.",
    wingWidth: "A wing has a width.",
    wingSpread: "The upper edges of the wings stand apart.",
  }),
  constraints: [
    {
      terms: { height: 1, ring: -1, thickness: -1 },
      minimum: 0,
      reason: "The wings rise above the hinge.",
    },
  ],
} satisfies IAutoMovieModelDraw<Dimension>;
