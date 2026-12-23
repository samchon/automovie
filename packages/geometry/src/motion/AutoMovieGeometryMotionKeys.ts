import { selectMotionKeys } from "../internal/motion-keys/selectMotionKeys";
import { solveMotionKeys } from "../internal/motion-keys/solveMotionKeys";

/** Keys for a value that is cheap to blend and costly to solve at every pose. */
export namespace AutoMovieGeometryMotionKeys {
  /** Solve a motion only where straight lines between keys would miss its value. */
  export const select: typeof selectMotionKeys = selectMotionKeys;

  /** Select the same keys while several values are solved at once. */
  export const solve: typeof solveMotionKeys = solveMotionKeys;
}
