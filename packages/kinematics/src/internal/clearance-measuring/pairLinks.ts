import type { AutoMovieKinematicsClearanceMeasuring } from "../../services/AutoMovieKinematicsClearanceMeasuring";
import type { IPairLaw } from "../staging-reporting/IPairLaw";
import type { ISolidUnit } from "../staging-reporting/ISolidUnit";
import type { IIndexedLink } from "./IIndexedLink";
import type { IPairTable } from "./IPairTable";

/**
 * List the pairs of whole links over a time in which the table does not change.
 *
 * Where solids of one link keep unlike gaps to another one, the least gap counts for the link, and
 * a solid that may pass through lets the whole link pass. A pair of which neither body ever moves
 * is left out.
 *
 * @param first Number of the first link of each body among all links.
 */
export function pairLinks(
  { units, lawOf, candidates }: IPairTable.IDuring,
  moves: readonly boolean[],
  first: Int32Array,
): readonly AutoMovieKinematicsClearanceMeasuring.IStagePair[] {
  const links: Map<number, IIndexedLink> = new Map();
  for (let index: number = 0; index < units.length; ++index) {
    const unit: ISolidUnit = units[index]!;
    const number: number = first[unit.body]! + unit.link;
    const link: IIndexedLink | undefined = links.get(number);
    if (link === undefined) links.set(number, { index, parts: [unit] });
    else link.parts.push(unit);
  }
  const partners: ((unit: number) => readonly number[]) | undefined = candidates?.();
  const all: readonly [number, IIndexedLink][] = [...links];
  const result: AutoMovieKinematicsClearanceMeasuring.IStagePair[] = [];
  for (let i: number = 0; i < all.length; ++i) {
    const [a, { index, parts: ones }]: [number, IIndexedLink] = all[i]!;
    // A whole link needs a law for every combination, including the two first
    // units. Their order also gives the original order of the whole links.
    const row: readonly number[] | undefined = partners?.(index);
    next: for (
      let k: number = row === undefined ? i + 1 : 0;
      k < (row?.length ??
      all.length);
      ++k
    ) {
      let b: number;
      let others: readonly ISolidUnit[];
      if (row === undefined) {
        b = all[k]![0];
        others = all[k]![1].parts;
      } else {
        const j: number = row[k]!;
        if (j <= index) continue;
        const unit: ISolidUnit = units[j]!;
        b = first[unit.body]! + unit.link;
        const link: IIndexedLink = links.get(b)!;
        if (link.index !== j) continue;
        others = link.parts;
      }
      if (!moves[ones[0]!.body] && !moves[others[0]!.body]) continue;
      let least: IPairLaw | null = null;
      for (const one of ones)
        for (const other of others) {
          const law: IPairLaw | string | null = lawOf(one, other);
          if (law === null || typeof law === "string") continue next;
          if (least === null || law.gap < least.gap) least = law;
        }
      if (least === null) continue;
      const { away, gap, isFirstInside, statement, type, yields } = least;
      const isTurned: boolean = type === "inside" && !isFirstInside;
      result.push({
        pair: {
          type: type === "inside" ? "inside" : "apart",
          a: isTurned ? b : a,
          b: isTurned ? a : b,
          gap,
        },
        statement,
        away,
        yields,
      });
    }
  }
  return result;
}
