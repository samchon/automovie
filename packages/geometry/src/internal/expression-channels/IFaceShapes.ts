import type { AutoMovieExpressionPreset } from "@automovie/interface";

/** Which shapes a face makes for its expressions. */
export interface IFaceShapes {
  /** The channels that each expression drives, and the factor of each. */
  readonly presets: Readonly<
    Partial<Record<AutoMovieExpressionPreset, readonly (readonly [string, number])[]>>
  >;
}
