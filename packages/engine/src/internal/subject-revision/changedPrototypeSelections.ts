import { IAutoMovieCompiledInstanceSet } from "@automovie/interface";

import { prepareSelectedPrototype } from "./prepareSelectedPrototype";

export function changedPrototypeSelections(
  before: IAutoMovieCompiledInstanceSet,
  after: IAutoMovieCompiledInstanceSet,
): number {
  let changed: number = Math.abs(before.count - after.count);
  const common: number = Math.min(before.count, after.count);
  const previous = prepareSelectedPrototype(before);
  const next = prepareSelectedPrototype(after);
  for (let slot: number = 0; slot < common; ++slot)
    if (
      previous(slot).key !== next(slot).key
    )
      ++changed;
  return changed;
}
