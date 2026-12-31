import { AutoMovieGeometryRigRoomOperations } from "@automovie/geometry";

import type { IFollower } from "./IFollower";
import type { IPoseProblem } from "./IPoseProblem";
import { divideShare } from "./divideShare";

/**
 * Find the unknown coordinates that follow another one as parts of a turn that is divided by
 * stated shares.
 *
 * A share whose parts are not stated is divided by their costs and needs nothing here.
 */
export function sharedFollowers(
  { rig, columns, near }: IPoseProblem.IBody,
  values: Float64Array,
): readonly IFollower[] {
  const found: IFollower[] = [];
  for (const [index, { coordinates, shares }] of rig.shares.entries()) {
    if (shares === null) continue;
    const members: readonly number[] = [...coordinates.keys()].filter(
      (member: number) => columns[coordinates[member]!]! >= 0 && shares[member]! > 0,
    );
    if (members.length < 2) continue;
    const parts = members.map((member: number) => {
      const coordinate: number = coordinates[member]!;
      const { least, most } = AutoMovieGeometryRigRoomOperations.roomOf(rig, coordinate, values);
      return {
        value: values[coordinate]!,
        near: near[coordinate]!,
        share: shares[member]!,
        least,
        most,
      };
    });
    const { lead, turn } = divideShare(parts);
    const leader: number = coordinates[members[lead]!]!;
    for (const [place, { near: from, share, least, most }] of parts.entries()) {
      if (place === lead) continue;
      const wanted: number = from + share * turn;
      const ratio: number = share / parts[lead]!.share;
      const falling: number = wanted > most || wanted <= least ? 0 : ratio;
      const growing: number = wanted >= most || wanted < least ? 0 : ratio;
      found.push({
        follower: coordinates[members[place]!]!,
        value: Math.min(Math.max(wanted, least), most),
        part: rig.rig.shares![index]!.id,
        corner: falling !== growing,
        slopes: (step) => [
          {
            leader,
            slope: step !== null && step[leader]! > 0 ? growing : falling,
          },
        ],
      });
    }
  }
  return found;
}
