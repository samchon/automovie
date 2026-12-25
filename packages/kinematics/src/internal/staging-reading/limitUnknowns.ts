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
  const named: Set<number> = new Set<number>(atoms.flatMap((
    atom,
  ): readonly number[] => {
    if (atom.type === "coordinate" && atom.path[0] === "by")
      return coordinateUnknowns(staging, roots, atom.use);
    return atom.type === "body" && atom.path[0] === "roots" ? [roots[atom.body]!] : [];
  }));
  const isRoot = (unknown: number): boolean => roots.includes(unknown);
  return new Set<number>(Array.from(may).filter((unknown: number): boolean =>
    named.has(unknown) || (isRoot(unknown) ? statement.roots : statement.by) === undefined));
}
