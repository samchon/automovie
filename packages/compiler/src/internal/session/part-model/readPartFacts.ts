import type { IAutoMoviePartUse } from "@automovie/interface";

import type { IPartFacts } from "./IPartFacts";

/** Read the tree of one declared part model once, without entering a model that it refers to. */
export function readPartFacts(root: IAutoMoviePartUse): IPartFacts {
  let draws: boolean = false;
  const references: Map<string, boolean> = new Map();
  /** The uses that are left, with whether the seed of the root reaches them. */
  const left: Map<IAutoMoviePartUse, boolean> = new Map([[root, true]]);
  // A map gives what is set during its walk, so a use whose second place the seed reaches comes again.
  for (const [use, reached] of left) {
    if (reached && (use.draw?.bands !== undefined || use.draw?.choices !== undefined))
      draws = true;
    if (use.part.type === "reference")
      references.set(use.part.id, reached || references.get(use.part.id) === true);
    else if (use.part.type === "assembly")
      for (const child of Object.values(use.part.uses)) {
        const open: boolean = reached && !isSeeded(child);
        const known: boolean | undefined = left.get(child);
        if (known === true || known === open) continue;
        left.delete(child);
        left.set(child, open);
      }
  }
  return {
    seeded: isSeeded(root),
    draws,
    references: Array.from(references, ([id, reached]) => ({ id, reached })),
  };
}

function isSeeded({ seed, draw }: IAutoMoviePartUse): boolean {
  return seed !== undefined || draw?.seed !== undefined;
}
