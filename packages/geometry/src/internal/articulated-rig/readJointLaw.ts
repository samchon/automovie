import type {
  IAutoMovieRigCouplingSum,
  IAutoMovieRigCouplingTable,
} from "@automovie/interface";

import type { IJointLaw } from "./IJointLaw";
import { isInvertible } from "./isInvertible";

/**
 * Read a coupling of a rig as the law of the joint that follows by it, or null where a pose
 * alone cannot follow it: it binds only at times or one way, leaves room, goes round without
 * end, or names a coordinate that is no joint of one axis.
 *
 * The first term of a sum is the one that follows, `-1 / factor` times all the others.
 *
 * @param name The joint of a coordinate, or null for one that is none.
 */
export function readJointLaw<Coordinate, Id>(
  coupling: Omit<IAutoMovieRigCouplingSum<Coordinate>, "id"> | Omit<IAutoMovieRigCouplingTable<Coordinate>, "id">,
  name: (coordinate: Coordinate) => Id | null,
): IJointLaw<Id> | null {
  if (coupling.while || coupling.at || coupling.oneWay) return null;
  const free: boolean = coupling.holds === undefined;
  if (coupling.type === "table") {
    const [id, leader] = [name(coupling.follower), name(coupling.leader)];
    if (id === null || leader === null || coupling.repeats) return null;
    const terms: readonly IJointLaw.ITerm<Id>[] = [
      { type: "table", id: leader, table: coupling.rows },
    ];
    return { id, reversible: free && isInvertible(terms), terms };
  }
  const { range: { least, most }, terms: [first, ...others] } = coupling;
  const id: Id | null = first ? name(first.coordinate) : null;
  if (
    !first ||
    id === null ||
    first.table ||
    first.times !== undefined ||
    !first.factor ||
    (first.count && !(Number.isSafeInteger(first.factor) && first.factor > 0)) ||
    least !== 0 ||
    most !== 0 ||
    !others.length
  )
    return null;
  const terms: IJointLaw.ITerm<Id>[] = [];
  for (const { coordinate, factor, count, table, times: by } of others) {
    if (count && !(Number.isSafeInteger(factor) && factor > 0)) return null;
    const leader: Id | null = name(coordinate);
    const times: Id | null | undefined = by === undefined
      ? undefined
      : name(by);
    if (leader === null || times === null || table?.repeats) return null;
    const ratio: number = 0 - factor / first.factor;
    terms.push({
      id: leader,
      ...(times === undefined ? {} : { times }),
      ...(table
        ? { type: "table" as const, table: table.rows.map(({ at, value }) => ({ leader: at, follower: value * ratio || 0 })) }
        : { type: "ratio" as const, ratio }),
    });
  }
  return { id, reversible: free && isInvertible(terms), terms };
}
