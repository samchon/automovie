import type {
  IAutoMovieCompilerQueryContext,
  IAutoMovieEnvironmentModelSource,
} from "@automovie/interface";

import { ownerPath } from "../path-tree/ownerPath";

/** What decides which model one entry places: the entry, the family, the id and how the scope is chosen. */
export function placedModelPath(
  entry: string, model: IAutoMovieCompilerQueryContext.IData<IAutoMovieEnvironmentModelSource>,
): string[] {
  if (model.type !== "reference")
    return [entry, model.type, model.id, "inline"];
  return [
    entry,
    model.target,
    model.id,
    ...(model.scope ? ["scoped", ...ownerPath(model.scope)] : ["lexical"]),
  ];
}
