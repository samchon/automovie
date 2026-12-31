import type { IAutoMovieCompilerReference, IAutoMoviePart, IAutoMoviePartLeaf } from "@automovie/interface";

/**
 * The color of every leaf, web and line that a declared part draws, in declaration order.
 *
 * @param include Chooses the leaves whose colors count; every leaf when absent.
 */
export function collectPartColors(
  part: IAutoMoviePart | IAutoMovieCompilerReference<"part-model">,
  include: (leaf: IAutoMoviePartLeaf) => boolean = () => true,
): (string | undefined)[] {
  if (!("type" in part)) return [];
  if (part.type === "leaf") return include(part) ? [part.element.color] : [];
  if (part.type !== "assembly") return [];
  return [
    ...Object.values(part.uses).flatMap((use) => collectPartColors(use.part, include)),
    ...Object.values(part.webs ?? {}).map((web) => web.color),
    ...Object.values(part.lines ?? {}).map((line) => line.color),
  ];
}

/**
 * The color that a declared part gives the use of the stated name, searched through nested uses.
 *
 * Without a color of its own the use reads `undefined`; a name that no use has throws.
 */
export function findPartColor(
  part: IAutoMoviePart | IAutoMovieCompilerReference<"part-model">,
  name: string,
): string | undefined {
  const found = findUse(part, name);
  if (found === undefined) throw new Error(`Missing part ${name}`);
  return collectPartColors(found)[0];
}

function findUse(
  part: IAutoMoviePart | IAutoMovieCompilerReference<"part-model">,
  name: string,
): IAutoMoviePart | IAutoMovieCompilerReference<"part-model"> | undefined {
  if (!("type" in part) || part.type !== "assembly") return undefined;
  for (const [key, use] of Object.entries(part.uses)) {
    if (key === name) return use.part;
    const nested = findUse(use.part, name);
    if (nested !== undefined) return nested;
  }
  return undefined;
}