import type { IAutoMovieModelConstraint } from "@automovie/interface";

import type { AutoMovieArchetypeRoundabout } from "../../models/architecture/structure/AutoMovieArchetypeRoundabout";

type Dimension = AutoMovieArchetypeRoundabout.Dimension;

const constraints: readonly IAutoMovieModelConstraint<Dimension>[] = [
  {
    terms: { height: 1, deck: -1 },
    minimum: 0,
    open: "minimum",
    reason: "The platform turns above the ground.",
  },
  {
    terms: { radius: 1, spindleRadius: -1 },
    minimum: 0,
    reason: "The spindle stands inside the platform.",
  },
  {
    terms: { radius: 1, inboard: -1 },
    minimum: 0,
    reason: "The grab bars stand on their own side of the spindle.",
  },
  {
    terms: { barHeight: 1, gripLength: -1 },
    minimum: 0,
    reason: "A hand's hold lies on its bar.",
  },
  {
    terms: { mass: 1, discMass: -1 },
    minimum: 0,
    reason: "The disc is a part of the roundabout's mass.",
  },
];

/** Four posts by default. Each post stands the stated inset from the rim. */
export const ROUNDABOUT_FIT = {
  bars: 4,
  laws: {
    barReach: {
      operator: "-",
      left: { dimension: "radius" },
      right: { dimension: "inboard" },
    },
  },
  constraints,
} as const;
