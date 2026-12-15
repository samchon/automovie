import type {
  AutoMovieVector3Tuple,
  IAutoMovieLoftSectionFrame,
} from "@automovie/interface";

import { humanHandSideReflect } from "../../../internal/hand/hand-side/humanHandSideReflect";
import { humanHandSideSided } from "../../../internal/hand/hand-side/humanHandSideSided";
import { humanHandSideSidedFrame } from "../../../internal/hand/hand-side/humanHandSideSidedFrame";

/**
 * The right side as the left's reflection: a ring with its phase reversed, so
 * the right side's point at phase t is the mirror of the left's at -t, and a
 * frame with its `v` turned over.
 */
export namespace AutoMovieHumanHandSide {
  /** Read a world point's mirror on a side. */
  export function sided(
    p: Readonly<AutoMovieVector3Tuple>,
    sign: 1 | -1,
  ): AutoMovieVector3Tuple {
    return humanHandSideSided(p, sign);
  }

  /** A side's frame from the left frame's. */
  export function sidedFrame(
    f: IAutoMovieLoftSectionFrame,
    sign: 1 | -1,
  ): IAutoMovieLoftSectionFrame {
    return humanHandSideSidedFrame(f, sign);
  }

  /**
   * A ring of one side from the left frame's: mirrored, its phase reversed so
   * the right side's point at phase t is the mirror of the left's at -t.
   */
  export function reflect(
    ring: readonly AutoMovieVector3Tuple[],
    sign: 1 | -1,
  ): AutoMovieVector3Tuple[] {
    return humanHandSideReflect(ring, sign);
  }
}
