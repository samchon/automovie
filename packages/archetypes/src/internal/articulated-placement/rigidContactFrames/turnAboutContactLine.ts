import type { IAutoMovieVector3 } from "@automovie/interface";
import type { AutoMovieArchetypeFrame } from "../../../core/AutoMovieArchetypeFrame";

import { prepareContactLineTurn } from "./prepareContactLineTurn";

/** Evaluate a single turn about a world line while keeping its pivot fixed. */
export function turnAboutContactLine(
  through: IAutoMovieVector3,
  direction: IAutoMovieVector3,
  degrees: number,
): AutoMovieArchetypeFrame.IMotion {
  return prepareContactLineTurn(through, direction)(degrees);
}
