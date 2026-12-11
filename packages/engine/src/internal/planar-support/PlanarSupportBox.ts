import type { AutoMovieEnginePlanarSupport } from "../../kinematics/AutoMovieEnginePlanarSupport";

/** Relative terminal Z, final heading, and final joint turn, respectively. */
export type PlanarSupportBox = readonly [
  AutoMovieEnginePlanarSupport.IBounds,
  AutoMovieEnginePlanarSupport.IBounds,
  AutoMovieEnginePlanarSupport.IBounds,
];
