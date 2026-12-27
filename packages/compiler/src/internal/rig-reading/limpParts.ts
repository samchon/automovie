import type { IAutoMovieModelYield } from "@automovie/interface";

import type { ILimpPart } from "./ILimpPart";
import type { IModelSource } from "./IModelSource";

/**
 * Join the parts of the model that one declared limp part became.
 *
 * Each solid of a shape is a part of its own, such as a bar of a bent rope or a cell of a
 * dome. Its innermost source names the declared part and the number of the solid.
 */
export function limpParts<Type extends IAutoMovieModelYield["type"]>(
  source: Pick<IModelSource, "features" | "yields">,
  type: Type,
): readonly ILimpPart<Type>[] {
  const sources: Map<string, IModelSource["features"][number]["source"]> = new Map();
  for (const { partId, source: own } of source.features) {
    if (typeof own.feature === "string") continue;
    const before = sources.get(partId);
    if (before === undefined || own.path.length > before.path.length)
      sources.set(partId, own);
  }
  const groups: Map<string, {
    readonly give: ILimpPart<Type>["give"];
    readonly solids: { readonly part: string; readonly order: number }[];
  }> = new Map();
  for (const [part, give] of Object.entries(source.yields)) {
    if (!isOf(give, type)) continue;
    const own = sources.get(part);
    const name: string = own === undefined
      ? part
      : own.path.length === 1
        ? own.path[0]!
        : JSON.stringify(own.path);
    const group = groups.get(name) ?? { give, solids: [] };
    group.solids.push({
      part,
      order: typeof own?.feature === "number" ? own.feature : 0,
    });
    groups.set(name, group);
  }
  return [...groups].map(([name, { give, solids }]) => ({
    id: solids.length === 1 ? solids[0]!.part : name,
    parts: solids.sort((a, b) => a.order - b.order).map(({ part }) => part),
    give,
  }));
}

function isOf<Type extends IAutoMovieModelYield["type"]>(
  give: IAutoMovieModelYield,
  type: Type,
): give is Extract<IAutoMovieModelYield, { readonly type: Type }> {
  return give.type === type;
}
