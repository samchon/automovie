import type {
  IAutoMovieResolvedRig,
  IAutoMovieRigRange,
} from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations";
import type { IRigFollowBounds } from "./IRigFollowBounds";
import type { RigCoupling } from "./RigCoupling";
import { ballOf } from "./ballOf";
import { boundRod } from "./boundRod";
import { boundRows } from "./boundRows";
import { boundTerm } from "./boundTerm";
import { followersOf } from "./followersOf";
import { leadersOf } from "./leadersOf";
import { swingAxis } from "./swingAxis";
import { swungAngle } from "./swungAngle";

/**
 * Bound what a coupling gives to one of its followers while each leader is anywhere between two
 * values.
 *
 * It is exact for a table, a rod and a sum in which each coordinate counts once. A sum that reads
 * one of them twice is never bounded too narrowly, and neither is the swing of a ball: the
 * direction of the axis turns by no more than the swing changes, so its angle stays within half
 * the diagonal of the box around the angle in the middle.
 *
 * @param follower One of `followersOf`.
 * @param from Least value of each coordinate of the rig. Those of the leaders alone are read.
 * @param to Greatest value of each.
 * @returns `null` when the coupling gives this coordinate no value.
 */
export function boundsOf(
  rig: Pick<IAutoMovieResolvedRig, "rig" | "links" | "coordinates">,
  coupling: RigCoupling,
  follower: number,
  from: ArrayLike<number>,
  to: ArrayLike<number>,
): IRigFollowBounds | null {
  if (!followersOf(coupling).includes(follower)) return null;
  const room = (coordinate: number): IAutoMovieRigRange => ({
    least: from[coordinate]!,
    most: to[coordinate]!,
  });
  if (coupling.type === "table") {
    const { least, most, way, steepest } = boundRows(
      { rows: coupling.rows, repeats: coupling.repeats === true },
      room(coupling.leader),
    );
    return {
      least,
      most,
      leaders: [{ leader: coupling.leader, way, steepest }],
    };
  }
  if (coupling.type === "rod") return boundRod(coupling, room(coupling.leader));
  if (coupling.type === "swing") {
    const [x, y]: readonly [IAutoMovieRigRange, IAutoMovieRigRange] = [
      room(coupling.ball),
      room(coupling.ball + 1),
    ];
    const reach: number = hypotBinary64(x.most - x.least, y.most - y.least) / 2;
    const middle: number = reach < 180
      ? swungAngle(coupling.from, swingAxis(ballOf(rig, coupling.ball), (x.least + x.most) / 2, (y.least + y.most) / 2).direction).angle
      : 0;
    const { least, most, steepest } = boundRows(
      { rows: coupling.rows, repeats: false },
      {
        least: Math.max(0, middle - reach),
        most: Math.min(180, middle + reach),
      },
    );
    const leader = (
      number: number,
      own: IAutoMovieRigRange,
    ): IRigFollowBounds.ILeader =>
      ({
        leader: number,
        way: steepest === 0 ? 0 : steepest * (own.most - own.least),
        steepest,
      });
    return {
      least,
      most,
      leaders: [leader(coupling.ball, x), leader(coupling.ball + 1, y)],
    };
  }
  if (coupling.type !== "sum") return null;
  const { coordinates, factors, most: sum } = coupling;
  const own: number = factors[coordinates.indexOf(follower)]!;
  let [least, most]: [number, number] = [sum / own, sum / own];
  const moves: IRigFollowBounds.ILeader[] = [];
  for (const slot of coordinates.keys()) {
    const slope: number = -factors[slot]! / own;
    // A term without a share counts for nothing, also where its coordinate has no end.
    if (slope === 0 || coordinates[slot] === follower) continue;
    const term: IRigFollowBounds = boundTerm(coupling, slot, room);
    least += slope * (slope > 0 ? term.least : term.most);
    most += slope * (slope > 0 ? term.most : term.least);
    for (const { leader, way, steepest } of term.leaders)
      moves.push({
        leader,
        way: way === 0 ? 0 : Math.abs(slope) * way,
        steepest: Math.abs(slope) * steepest,
      });
  }
  const leaders: readonly IRigFollowBounds.ILeader[] = leadersOf(
    coupling,
    follower,
  ).map((leader) => {
    const own: readonly IRigFollowBounds.ILeader[] = moves.filter(
      (one) => one.leader === leader,
    );
    return {
      leader,
      way: own.reduce((all, { way }) => all + way, 0),
      steepest: own.reduce((all, { steepest }) => all + steepest, 0),
    };
  });
  return { least, most, leaders };
}
