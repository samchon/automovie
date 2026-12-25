import type { IAutoMovieModelConstraint } from "@automovie/interface";

import type { AutoMovieArchetypeSiegeEngine } from "../../models/weapons/AutoMovieArchetypeSiegeEngine";

type Constraint = IAutoMovieModelConstraint<AutoMovieArchetypeSiegeEngine.Dimension>;

const SHARED: readonly Constraint[] = [
  {
    terms: { reach: 1, release: -1 },
    minimum: 0,
    reason: "The stone leaves before the arm stops.",
  },
  {
    terms: { beam: 1, pinDiameter: -1 },
    minimum: 0,
    reason: "The release rod is thinner than the timber that bears it.",
  },
  {
    terms: { pinTravel: 1, pinDiameter: -0.5 },
    minimum: 0,
    reason: "The drawn release rod lets the arm go.",
  },
  {
    terms: { pouchWidth: 1, pouchWall: -2 },
    minimum: 0,
    reason: "The stone lies between the pouch's sides.",
  },
];

/**
 * Dimensional and mass containment rows for each siege engine, by what pulls its short arm.
 */
export const SIEGE_ENGINE_FITS: Readonly<
  Record<AutoMovieArchetypeSiegeEngine.Pull, readonly Constraint[]>
> = {
  box: [
    ...SHARED,
    {
      terms: { mass: 1, armMass: -1, counterweight: -1 },
      minimum: 0,
      reason: "The engine weighs more than its arm and its counterweight.",
    },
  ],
  crew: [
    ...SHARED,
    {
      terms: { mass: 1, armMass: -1 },
      minimum: 0,
      reason: "The engine weighs more than its arm.",
    },
  ],
};
