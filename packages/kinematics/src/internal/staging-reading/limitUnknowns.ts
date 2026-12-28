import type {
  IAutoMovieResolvedStaging,
  IAutoMovieResolvedStatement,
} from "@automovie/interface";

import type { ResolvedAtom } from "./ResolvedAtom";
import { coordinateUnknowns } from "./coordinateUnknowns";

/**
 * Leave out what a goal does not let move: the coordinates beside `by` and the roots
 * beside `roots`. A list that is absent leaves out nothing.
 *
 * @param roots The numbering, by `numberUnknowns`.
 */
export function limitUnknowns(
  staging: IAutoMovieResolvedStaging,
  roots: Int32Array,
  { statement }: IAutoMovieResolvedStatement,
  atoms: readonly ResolvedAtom[],
  may: ReadonlySet<number>,
): ReadonlySet<number> {
  if (
    statement.type !== "goal" ||
    (statement.by === undefined &&
    statement.roots === undefined)
  )
    return may;
  const named: Set<number> = new Set<number>();
  for (let i: number = 0; i < atoms.length; ++i) {
    const atom: ResolvedAtom = atoms[i]!;
    if (atom.type === "coordinate" && atom.path[0] === "by") {
      const list: readonly number[] = coordinateUnknowns(staging, roots, atom.use);
      for (let j: number = 0; j < list.length; ++j) named.add(list[j]!);
    } else if (atom.type === "body" && atom.path[0] === "roots") {
      named.add(roots[atom.body]!);
    }
  }
  const kept: Set<number> = new Set<number>();
  if (statement.by !== undefined && statement.roots !== undefined) {
    for (const unknown of may)
      if (named.has(unknown)) kept.add(unknown);
    return kept;
  }
  const rootSet: ReadonlySet<number> = new Set<number>(roots);
  const keepUnlistedRoots: boolean = statement.roots === undefined;
  for (const unknown of may)
    if (named.has(unknown) || (rootSet.has(unknown) === keepUnlistedRoots))
      kept.add(unknown);
  return kept;
}
