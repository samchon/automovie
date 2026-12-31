import type { IAutoMovieWorkObserver } from "@automovie/interface";

import type { AutoMovieKinematicsRankedProgram } from "../../services/AutoMovieKinematicsRankedProgram";
import { solveStructuredRanks } from "./solveStructuredRanks";

/**
 * Serve the ranks one after the other, each in the freedom that the stronger
 * ones leave.
 *
 * The first rank is tried as if it could be kept. That is the answer of least
 * squares when it can, and it costs no round for the softness.
 *
 * @reference [DAQP](https://github.com/darnstrom/daqp): hierarchical quadratic programming driver.
 */
export function solveRanks(
  props: AutoMovieKinematicsRankedProgram.IProps,
  work?: IAutoMovieWorkObserver,
): AutoMovieKinematicsRankedProgram.IStep {
  const { size, ranks, weights, rounds, tolerance } = props;
  return solveStructuredRanks({
    ...(work && { work }),
    size,
    ranks,
    weights,
    rounds,
    ...(props.start ? { start: props.start } : {}),
    ...(tolerance !== undefined ? { tolerance } : {}),
  });
}
