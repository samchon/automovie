import type {
  IAutoMovieCompilerQueryContext,
  IAutoMovieEnvironmentModelSource,
} from "@automovie/interface";

import { ownerPath } from "../path-tree/ownerPath";
import { environmentLocalKey } from "./environmentLocalKey";

/** What decides which model one entry places: the entry, the family, the id and how the scope is chosen. */
export function placedModelPath(
  entry: string, model: IAutoMovieCompilerQueryContext.IData<IAutoMovieEnvironmentModelSource>,
): string[] {
  if (model === null || typeof model !== "object")
    return [entry, "invalid-model", String(model)];
  if ("part" in model) {
    if (
      model.part !== null &&
      typeof model.part === "object" &&
      model.part.type === "reference" &&
      isPlainPartReference(model)
    ) {
      return [
        entry,
        "part-model",
        model.part.id,
        ...(model.part.scope ? ["scoped", ...ownerPath(model.part.scope)] : ["lexical"]),
      ];
    }
    return [entry, "part-use", environmentLocalKey(model)];
  }
  if (model.type !== "reference")
    return [entry, model.type, model.id, "inline"];
  return [
    entry,
    model.target,
    model.id,
    ...(model.scope ? ["scoped", ...ownerPath(model.scope)] : ["lexical"]),
  ];
}

function isPlainPartReference(
  use: Extract<
    IAutoMovieCompilerQueryContext.IData<IAutoMovieEnvironmentModelSource>,
    { readonly part: unknown }
  >,
): boolean {
  return (
    use.when === undefined &&
    use.enabled === undefined &&
    use.detail === undefined &&
    use.seed === undefined &&
    use.values === undefined &&
    use.choices === undefined &&
    use.draw === undefined &&
    use.bindings === undefined &&
    use.copies === undefined &&
    use.course === undefined &&
    use.mirror === undefined &&
    use.share === undefined &&
    use.densityFrom === undefined &&
    use.scale === undefined &&
    use.slot === undefined
  );
}
