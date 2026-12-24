import type {
  IAutoMovieAffordance,
  IAutoMovieCompiledModel,
  IAutoMovieModelPart,
} from "@automovie/interface";

import type { IResolvedLine } from "./IResolvedLine";
import { measureLine } from "./measureLine";

export function resolveLine(
  line: IAutoMovieCompiledModel.ILine,
  parts: readonly IAutoMovieModelPart[],
  affordances: readonly IAutoMovieAffordance[],
): IResolvedLine {
  return measureLine(
    line,
    (id: string) => parts.find((part: IAutoMovieModelPart): boolean => part.id === id)?.transform,
    (id: string) => affordances.find((site: IAutoMovieAffordance): boolean => site.id === id)?.frame,
  );
}
