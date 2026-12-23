import type { IAutoMovieExpressionRecipe } from "@automovie/interface";

/** How one way of singing holds a passage. */
export interface ISungPassage {
  /** Metres from the lips to the microphone. */
  readonly distance: number;

  /** Degrees the head goes back; ahead below 0. */
  readonly headBack: number;

  /** Degrees the trunk leans in. */
  readonly lean: number;

  /** Where the free palm goes from its shoulder, in forearm lengths outward, up and ahead. */
  readonly palm: readonly [out: number, up: number, ahead: number];

  /** The face at its fullest. */
  readonly face: IAutoMovieExpressionRecipe;
}
