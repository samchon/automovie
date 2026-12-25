import type { AutoMovieKinematicsClearanceMeasuring } from "../../services/AutoMovieKinematicsClearanceMeasuring";
import type { IPairLaw } from "../staging-reporting/IPairLaw";
import type { ISolidUnit } from "../staging-reporting/ISolidUnit";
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
  { units, lawOf }: IPairTable.IDuring,
  moves: readonly boolean[],
  first: Int32Array,
): readonly AutoMovieKinematicsClearanceMeasuring.IStagePair[] {
  const links: Map<number, ISolidUnit[]> = new Map();
  for (const unit of units) {
    const number: number = first[unit.body]! + unit.link;
    links.set(number, [...(links.get(number) ?? []), unit]);
  }
  const all: readonly (readonly [number, readonly ISolidUnit[]])[] = [...links];
  return all.flatMap(([a, ones], index) =>
    all.slice(index + 1).flatMap((
      [b, others],
    ): readonly AutoMovieKinematicsClearanceMeasuring.IStagePair[] => {
      if (!moves[ones[0]!.body] && !moves[others[0]!.body]) return [];
      let least: IPairLaw | null = null;
      for (const one of ones)
        for (const other of others) {
          const law: IPairLaw | string | null = lawOf(one, other);
          if (law === null || typeof law === "string") return [];
          if (least === null || law.gap < least.gap) least = law;
        }
      if (least === null) return [];
      const { away, gap, isFirstInside, statement, type, yields } = least;
      const isTurned: boolean = type === "inside" && !isFirstInside;
      return [{ pair: { type: type === "inside" ? "inside" : "apart", a: isTurned ? b : a, b: isTurned ? a : b, gap }, statement, away, yields }];
    }));
}
