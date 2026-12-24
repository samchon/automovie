import type {
  IAutoMovieHumanDentition,
  IAutoMovieHumanMouthPrior,
} from "@automovie/interface";

/** Every measure of a person's teeth, measured or the mean. */
export interface IHumanDentition extends Readonly<Required<Omit<IAutoMovieHumanDentition, "upper" | "lower">>> {
  /** Crowns of one half of each jaw, from the central incisor back. */
  readonly upper: readonly IAutoMovieHumanMouthPrior.ITooth[];
  readonly lower: readonly IAutoMovieHumanMouthPrior.ITooth[];
}
