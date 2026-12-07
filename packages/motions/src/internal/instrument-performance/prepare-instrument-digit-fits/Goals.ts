import type {
  AutoMovieHumanDigit,
  IAutoMovieHumanDigitGoal,
} from "@automovie/interface";

/** The contact goal of each digit that has one. */
export type Goals = Readonly<Partial<Record<AutoMovieHumanDigit, IAutoMovieHumanDigitGoal>>>;
