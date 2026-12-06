import type {
  IAutoMovieHumanLimbGoal,
  IAutoMoviePose,
  IAutoMovieSeededChainFit,
} from "@automovie/interface";

/**
 * A seeded limb placed in closed form at its goal, or `null` when its seed
 * places no hinged chain there.
 */
export type SeededAt = (
  pose: IAutoMoviePose,
  goal: IAutoMovieHumanLimbGoal,
  seed: NonNullable<IAutoMovieHumanLimbGoal["seed"]>,
) => IAutoMovieSeededChainFit | null;
