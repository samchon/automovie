import type { IAutoMoviePartUse } from "@automovie/interface";

import type { IPartFacts } from "./IPartFacts";
import { createPartGroupReader } from "./createPartGroupReader";
import { partDraw } from "./partDraw";

/** Read the tree of one declared part model once, without entering a model that it refers to. */
export function readPartFacts(
  root: IAutoMoviePartUse,
  identify?: (part: Extract<IAutoMoviePartUse["part"], { type: "reference" }>) => string,
  visitGroup?: (count: number) => void,
): IPartFacts {
  const expand = createPartGroupReader(visitGroup);
  let draws: boolean = false;
  const references: Map<string, boolean> = new Map();
  /** The uses that are left, with whether the seed of the root reaches them. */
  const left: Map<IAutoMoviePartUse, boolean> = new Map([[root, true]]);
  // A map gives what is set during its walk, so a use whose second place the seed reaches comes again.
  for (const [use, reached] of left) {
    const draw = reached ? partDraw(use) : undefined;
    if (draw?.bands !== undefined || draw?.choices !== undefined)
      draws = true;
    if (use.part?.type === "reference") {
      const id: string = identify?.(use.part) ?? use.part.id;
      references.set(id, reached || references.get(id) === true);
    } else if (use.part?.type === "assembly") {
      const part = expand(use.part);
      visit(part.uses, reached);
      if (part.variants)
        for (const variant of part.variants)
          if (variant.uses) visit(variant.uses, reached);
    }
  }
  function visit(uses: Readonly<Record<string, IAutoMoviePartUse>>, reached: boolean): void {
    for (const child of Object.values(uses)) {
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

function isSeeded(use: IAutoMoviePartUse): boolean {
  return use.seed !== undefined || partDraw(use)?.seed !== undefined;
}
