import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { prepareContactLineTurnRigidContactFrames } from "./prepareContactLineTurnRigidContactFrames";

/** Evaluate a single turn about a world line while keeping its pivot fixed. */
export function turnAboutContactLineRigidContactFrames(
  through: IAutoMovieVector3,
  direction: IAutoMovieVector3,
  degrees: number,
): AutoMovieArchetypeFrame.IMotion {
  return prepareContactLineTurnRigidContactFrames(through, direction)(degrees);
}
