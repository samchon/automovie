import type {
  AutoMovieExpressionPreset,
  IAutoMovieHumanVisemeWeights,
} from "@automovie/interface";

/** Which shapes a face makes for its expressions and for the sounds it speaks. */
export interface IFaceShapes {
  /** The channels that each expression drives, and the factor of each. */
  readonly presets: Readonly<
    Partial<Record<AutoMovieExpressionPreset, readonly (readonly [string, number])[]>>
  >;

  /** The expression whose mouth each sound takes. A sound left out moves none. */
  readonly mouths: readonly (readonly [
    keyof IAutoMovieHumanVisemeWeights,
    AutoMovieExpressionPreset,
  ])[];
}
