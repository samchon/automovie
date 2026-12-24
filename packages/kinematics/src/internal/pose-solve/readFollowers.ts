import { readClipRow } from "../clip-fitting/readClipRow";
import type { IPoseProblem } from "./IPoseProblem";
import { coordinateRange } from "./coordinateRange";
import { divideShare } from "./divideShare";

/** A coordinate whose value another one gives, in their own units. */
interface IFollower {
  readonly follower: number;
  readonly leader: number;

  /** Its value at the present value of the leader. */
  readonly value: number;

  /** Its change for one unit of the leader, where the leader falls and where it grows. */
  readonly slopes: readonly [falling: number, growing: number];

  /** Name of the coupling or share in the rig. */
  readonly part: string;
}

/**
 * Find the unknown coordinates that follow another one: by the rows of a table, or as one
 * part of a turn that is divided by stated shares.
 *
 * A share whose parts are not stated is divided by their costs and needs nothing here.
 */
export function readFollowers({ rig, columns, near }: IPoseProblem.IBody, values: Float64Array): readonly IFollower[] {
  const found: IFollower[] = [];
  for (const [index, coupling] of rig.couplings.entries()) {
    if (coupling.type !== "table" || columns[coupling.follower]! < 0) continue;
    const { leader, follower, rows } = coupling;
    const at: number = values[leader]!;
    const count: number = rows.length / 2;
    const slope = (row: number): number => (row < 0 || row > count - 2 ? 0 : (rows[2 * row + 3]! - rows[2 * row + 1]!) / (rows[2 * row + 2]! - rows[2 * row]!));
    let above: number = 0;
    while (above < count && rows[2 * above]! <= at) ++above;
    const growing: number = slope(above - 1);
    const falling: number = above > 0 && rows[2 * (above - 1)] === at ? slope(above - 2) : growing;
    found.push({ follower, leader, value: readClipRow(rows, 2, at, 1), slopes: [falling, growing], part: rig.rig.couplings![index]!.id });
  }
  for (const [index, { coordinates, shares }] of rig.shares.entries()) {
    if (shares === null) continue;
    const members: readonly number[] = [...coordinates.keys()].filter((member: number) => columns[coordinates[member]!]! >= 0 && shares[member]! > 0);
    if (members.length < 2) continue;
    const parts = members.map((member: number) => {
      const coordinate: number = coordinates[member]!;
      return { value: values[coordinate]!, near: near[coordinate]!, share: shares[member]!, ...coordinateRange(rig, coordinate, values) };
    });
    const { lead, turn } = divideShare(parts);
    for (const [place, { near: from, share, least, most }] of parts.entries()) {
      if (place === lead) continue;
      const wanted: number = from + share * turn;
      const ratio: number = share / parts[lead]!.share;
      found.push({
        follower: coordinates[members[place]!]!, leader: coordinates[members[lead]!]!, value: Math.min(Math.max(wanted, least), most),
        slopes: [wanted > most || wanted <= least ? 0 : ratio, wanted >= most || wanted < least ? 0 : ratio], part: rig.rig.shares![index]!.id,
      });
    }
  }
  return found;
}
