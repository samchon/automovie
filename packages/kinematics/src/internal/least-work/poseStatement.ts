import type { AutoMovieCompilerSide } from "@automovie/interface";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import type { AutoMovieKinematicsStatementMeasuring } from "../../services/AutoMovieKinematicsStatementMeasuring";
import { prepareStatementPose } from "./prepareStatementPose";

/** Read every body that a statement reads, at one second and at the moments from which it keeps something, or say what is missing. */
export function poseStatement(
  props: Pick<AutoMovieKinematicsBaseChecking.IProps, "staging" | "schedule" | "reads" | "pieces">,
  number: number,
  second: number,
  side: AutoMovieCompilerSide,
): Pick<AutoMovieKinematicsStatementMeasuring.IProps, "pose" | "kept"> | string {
  return prepareStatementPose(props, number)(second, side);
}
