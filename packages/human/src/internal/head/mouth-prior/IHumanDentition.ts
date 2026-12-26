import type {
  IAutoMovieHumanDentition,
  IAutoMovieHumanMouthPrior,
} from "@automovie/interface";

/** Every measure of a person's teeth, measured or the mean. */
export interface IHumanDentition extends Readonly<Required<Omit<
  IAutoMovieHumanDentition, "set" | "upper" | "lower" | "left" | "right" | "missing" | "gum"
>>> {
  /** Tooth set resolved for the arches. */
  readonly set: "permanent" | "deciduous";

  /** Crowns of the upper jaw. */
  readonly upper: IHumanDentition.IRows;

  /** Crowns of the lower jaw. */
  readonly lower: IHumanDentition.IRows;

  /** Form of the gums. */
  readonly gum: Required<IAutoMovieHumanDentition.IGum>;
}
export namespace IHumanDentition {
  /** Crowns of one jaw, each side from the middle backward. */
  export interface IRows {
    readonly right: readonly IAutoMovieHumanMouthPrior.ITooth[];
    readonly left: readonly IAutoMovieHumanMouthPrior.ITooth[];
  }
}
