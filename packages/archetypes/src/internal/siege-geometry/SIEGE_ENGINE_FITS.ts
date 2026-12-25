import type { IAutoMovieModelConstraint } from "@automovie/interface";

import type { AutoMovieArchetypeSiegeEngine } from "../../models/weapons/AutoMovieArchetypeSiegeEngine";

type Constraint = IAutoMovieModelConstraint<AutoMovieArchetypeSiegeEngine.Dimension>;

const SHARED: readonly Constraint[] = [
  {
    terms: { axleHeight: 1, tipDrop: -1 },
    minimum: 0,
    reason: "The cocked arm's tip stays above the ground.",
  },
  {
    terms: { reach: 1, release: -1 },
    minimum: 0,
    reason: "The stone leaves before the arm stops.",
  },
  {
    terms: { winchHeight: 1, winchRadius: -1 },
    minimum: 0,
    reason: "The crank turns above the ground.",
  },
  {
    terms: { winchHeight: 1, beam: -1, drumDiameter: -0.5 },
    minimum: 0,
    reason: "The drum turns above the base.",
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
 * How the moving parts of each engine pass its frame, all the way round and not
 * only at the ends of the arm's travel, by what pulls its short arm.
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
    {
      terms: { frameWidth: 1, post: -2, boxSide: -1 },
      minimum: 0,
      reason: "The counterweight swings between the posts.",
    },
    {
      terms: {
        axleHeight: 1,
        shortArm: -1,
        boxSide: -1,
        winchHeight: -1,
        drumDiameter: -0.5,
      },
      minimum: 0,
      reason: "The counterweight swings over the windlass.",
    },
  ],
  crew: [
    ...SHARED,
    {
      terms: { mass: 1, armMass: -1 },
      minimum: 0,
      reason: "The engine weighs more than its arm.",
    },
    {
      terms: { frameWidth: 1, post: -2, buttDiameter: -1 },
      minimum: 0,
      reason: "The arm swings between the posts.",
    },
    {
      terms: {
        axleHeight: 1,
        shortArm: -1,
        winchHeight: -1,
        drumDiameter: -0.5,
      },
      minimum: 0,
      reason: "The short arm swings over the windlass.",
    },
  ],
};
