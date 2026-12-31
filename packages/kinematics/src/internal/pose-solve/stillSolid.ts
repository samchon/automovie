import type { IAutoMovieResolvedStatement, IAutoMovieResolvedStaging } from "@automovie/interface";

import { linksOfPart } from "../frame-owners/linksOfPart";

/**
 * The solid of a pair whose motion the statement of the pair leaves as it is, so that a pose may not move it to keep
 * the pair apart.
 *
 * A solid meeting can name the one side whose motion the touch changes. The other one goes on as if nothing had met
 * it. A solid of a carried load stands in no named part, so the named solid of the pair tells the sides.
 *
 * @param solids The pair by the numbers of its two links among all bodies.
 * @returns That number, `null` where neither side changes, or -1 where both may move or the sides cannot be told.
 */
export function stillSolid(
  { statement, sets }: Pick<IAutoMovieResolvedStatement, "statement" | "sets">,
  bodies: IAutoMovieResolvedStaging["bodies"],
  first: Int32Array,
  owner: (solid: number) => number,
  { a, b }: { readonly a: number; readonly b: number },
): number | null {
  if (statement.type !== "meeting" || statement.law.type !== "solid" || statement.law.moves === undefined) return -1;
  const { moves } = statement.law;
  if (moves === "none") return null;
  const side: 0 | 1 = moves === "a" ? 0 : 1;
  const has = (index: number, solid: number): boolean => {
    const body: number = owner(solid);
    return sets[index]?.parts.some((part) =>
      part.body === body && linksOfPart(bodies[body]!.rig, part).includes(solid - first[body]!)) === true;
  };
  for (const [index, isStill] of [[side, false], [1 - side, true]] as const) {
    const one: boolean = has(index, a);
    if (one !== has(index, b)) return one !== isStill ? b : a;
  }
  return -1;
}
