import type { IAutoMoviePartUse } from "@automovie/interface";

import type { IPartOutline } from "./IPartOutline";

/** Tell of a registered part model whether it contains itself and whether a seed matters to it. */
export function outlinePartModel(
  id: string,
  resolve: (id: string) => IAutoMoviePartUse | null,
): IPartOutline {
  let cyclic: boolean = false;
  let draws: boolean = false;
  // A use that is reached with the seed and without it is walked for each, and no more.
  const seen: readonly [Set<IAutoMoviePartUse>, Set<IAutoMoviePartUse>] = [new Set(), new Set()];
  const root: IAutoMoviePartUse | null = resolve(id);
  if (root !== null) visit(root, true, true);
  return { cyclic, draws };

  /** @param open Whether the seed of the root reaches this use. */
  function visit(use: IAutoMoviePartUse, open: boolean, first: boolean): void {
    const reached: boolean = open &&
      (first || (use.seed === undefined && use.draw?.seed === undefined));
    const known: Set<IAutoMoviePartUse> = seen[reached ? 1 : 0];
    if (known.has(use)) return;
    known.add(use);
    if (reached && (use.draw?.bands !== undefined || use.draw?.choices !== undefined))
      draws = true;
    if (use.part.type === "assembly")
      for (const child of Object.values(use.part.uses)) visit(child, reached, false);
    else if (use.part.type === "reference") {
      if (use.part.id === id) cyclic = true;
      const target: IAutoMoviePartUse | null = resolve(use.part.id);
      if (target !== null) visit(target, reached, false);
    }
  }
}
