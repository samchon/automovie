import type { IAutoMovieHumanBodyLane } from "@automovie/interface";

import { humanBodyLaneDefine } from "./humanBodyLaneDefine";
import { humanBodyLaneRealize } from "./humanBodyLaneRealize";

/**
 * Assemble and fully realize the body lane through its shared definition.
 *
 * @param input The trunk, both sides' parts and their folds.
 * @returns The chains, the realized body and the diagnostics.
 */
export function humanBodyLaneCreate(
  input: IAutoMovieHumanBodyLane.IInput,
): IAutoMovieHumanBodyLane.IOutput {
  return humanBodyLaneRealize(humanBodyLaneDefine(input));
}
