import type { IAutoMovieModelConstraint } from "@automovie/interface";

import type { AutoMovieArchetypeInhaler } from "../../../../../templates/props/AutoMovieArchetypeInhaler";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";

/** Fit the canister and the mouthpiece to the same sleeve in both declarations. */
export function inhalerFits(
  build: AutoMovieArchetypeInhaler.IBuild,
): readonly IAutoMovieModelConstraint<Exclude<AutoMovieArchetypeInhaler.Dimension, "mass">>[] {
  const { wall, sleeve, canister, mouthpiece } = build;
  const twiceWall = scaled<never>(2, wall);
  return [
    {
      terms: { reach: 1, width: scaled<never>(-0.5, sum<never>(1, canister)) },
      minimum: 0,
      open: "minimum",
      reason: "The mouthpiece begins at the canister's side.",
    },
    {
      terms: { reach: 1, width: -1 },
      minimum: 0,
      open: "minimum",
      reason: "The mouthpiece projects beyond the sleeve.",
    },
    {
      terms: { height: difference<never>(1, sleeve), travel: -1 },
      minimum: 0,
      reason: "The pressed canister still stands out of the sleeve.",
    },
    {
      terms: { width: difference<never>(difference<never>(1, twiceWall), canister) },
      minimum: 0,
      reason: "The canister slides inside the sleeve bore.",
    },
    {
      terms: { width: difference<never>(mouthpiece.wide, twiceWall) },
      minimum: 0,
      open: "minimum",
      reason: "The mouthpiece wall leaves an open passage.",
    },
    {
      terms: { width: difference<never>(mouthpiece.above, wall) },
      minimum: 0,
      reason: "The mouthpiece starts above the closed foot.",
    },
    {
      terms: {
        height: sleeve,
        width: scaled<never>(-1, sum<never>(mouthpiece.above, mouthpiece.wide)),
      },
      minimum: 0,
      reason: "The upper lip stays below the sleeve rim.",
    },
    {
      terms: { height: sleeve, width: scaled<never>(-1, wall), travel: -1 },
      minimum: 0,
      open: "minimum",
      reason: "The sleeve guides the canister even at the top of its stroke.",
    },
  ];
}
