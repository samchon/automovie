import type {
  IAutoMovieCompiledModel,
  IAutoMovieModelPart,
  IAutoMovieModelPlace,
} from "@automovie/interface";

import type { ILinePose } from "./ILinePose";
import { prepareLines } from "./prepareLines";

export function poseLines(
  lines: readonly IAutoMovieCompiledModel.ILine[],
  parts: IAutoMovieModelPart[],
  affordances: IAutoMovieModelPlace[],
): Pick<ILinePose, "parts" | "affordances"> {
  if (!lines.length) return { parts, affordances };
  const pose: ILinePose = prepareLines(lines, parts, affordances)(
    (part: IAutoMovieModelPart): IAutoMovieModelPart => part,
    (site: IAutoMovieModelPlace): IAutoMovieModelPlace => site,
  );
  return { parts: pose.parts, affordances: pose.affordances };
}
