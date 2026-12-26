import type {
  IAutoMovieCompiledModel,
  IAutoMovieModelPart,
  IAutoMovieModelPlace,
} from "@automovie/interface";

import type { IResolvedLine } from "./IResolvedLine";
import { measureLine } from "./measureLine";

export function resolveLine(
  line: IAutoMovieCompiledModel.ILine,
  parts: readonly IAutoMovieModelPart[],
  affordances: readonly IAutoMovieModelPlace[],
  path?: readonly (string | number)[],
): IResolvedLine {
  return measureLine(
    line,
    (id: string) => parts.find((part: IAutoMovieModelPart): boolean => part.id === id)?.transform,
    (id: string) => affordances.find((site: IAutoMovieModelPlace): boolean => site.id === id)?.frame,
    true,
    path,
  );
}
