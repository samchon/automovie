import type {
  AutoMovieHumanLimb,
  IAutoMovieSwivelSeed,
} from "@automovie/interface";

/**
 * Each traced limb's swivel and branch at a second.
 */
export type TrajectoryLimbSwivelsReader = (
  t: number,
) => Readonly<Partial<Record<AutoMovieHumanLimb, IAutoMovieSwivelSeed>>>;
