import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanHandScales,
} from "@automovie/interface";

import { humanHandMapHandPoint } from "../../../internal/hand/hand-map/humanHandMapHandPoint";

/**
 * The hand's map from the form's axes to the left frame: along, across and
 * through scales about an origin.
 */
export namespace AutoMovieHumanHandMap {
  /** A hand's map from the prior's axes to the left frame. */
  export function handPoint(
    q: Readonly<AutoMovieVector3Tuple>,
    hand: IAutoMovieHumanHandScales,
    origin: Readonly<AutoMovieVector3Tuple>,
  ): AutoMovieVector3Tuple {
    return humanHandMapHandPoint(q, hand, origin);
  }
}
