import type { IAutoMovieNaturalCubicSpline } from "../../construction/assembly/IAutoMovieNaturalCubicSpline";
import type { IAutoMovieHumanHeadLandmarks } from "../anthropometry/IAutoMovieHumanHeadLandmarks";
import type { IAutoMovieHumanHeadEyeOpening } from "../face/IAutoMovieHumanHeadEyeOpening";

/**
 * Places of one person's face, from their own head measures.
 *
 * Calibration millimetres: `+X` forward, `+Y` up and `+Z` left, from the
 * ankles' midpoint on the floor, with the head in the Frankfort plane.
 */
export interface IAutoMovieHumanHeadLayout {
  /** Height of the vertex. */
  vertex: number;

  /** Forward place of the vault's axis, half the head length behind glabella. */
  centre: number;

  /** Head length, glabella to opisthocranion. */
  length: number;

  /** Left eye. */
  left: IAutoMovieHumanHeadEyeOpening;

  /** Right eye. */
  right: IAutoMovieHumanHeadEyeOpening;

  /** The landmarks. */
  landmarks: IAutoMovieHumanHeadLandmarks;

  /**
   * The midline profile's forward departure from the vault's ellipse, by
   * height. The ellipse stands on `centre` and the glabella's height, with
   * half-axes half the `length` and up to the `vertex`.
   */
  profile: IAutoMovieNaturalCubicSpline;
}
