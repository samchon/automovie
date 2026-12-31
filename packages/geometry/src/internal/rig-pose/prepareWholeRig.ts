import type { IAutoMovieResolvedRig } from "@automovie/interface";

import { followerOf } from "../rig-room/followerOf";
import { leadersOf } from "../rig-room/leadersOf";
import type { IPosedRig } from "./IPosedRig";
import type { IWholeRig } from "./IWholeRig";
import { listRigFollowers } from "./listRigFollowers";
import { placeLinks } from "./placeLinks";

/**
 * Prepare a rig for whoever reads where all of its links are, with those that were left out of
 * it because they only follow.
 *
 * They follow by the couplings that were left out with them, one step for each. A rig from which
 * nothing was left out is read as it is. The longer rig has its own digest, because its numbers are
 * those of no other rig of the body, and one that has all its links again stays itself.
 */
export function prepareWholeRig(given: IAutoMovieResolvedRig): IWholeRig {
  const { whole } = given;
  if (!whole)
    return { rig: given, leaders: [], values: (values) => values, rates: (
      _,
      rates,
    ) => rates, read: (
      posed,
    ) => posed };
  const { first, links, coordinates, couplings } = whole;
  const rig: IAutoMovieResolvedRig = given.links.length === links.length
    ? given
    : {
        ...given,
        digest: `${given.digest}/whole`,
        rig: whole.rig,
        links,
        coordinates,
        couplings,
      };
  const laws: readonly (readonly [coupling: IAutoMovieResolvedRig.ICoupling, follower: number])[] =
    listRigFollowers(rig, new Set(Array.from({ length: first.coordinate }, (
      _,
      one,
    ) => one))).flatMap(
      (follower, index) => (index >= first.coupling
        ? [[couplings[index]!, follower] as const]
        : []),
    );
  const restValues: Float64Array = Float64Array.from(
    coordinates,
    ({ rest }) => rest,
  );
  const values = (known: Float64Array, out?: Float64Array): Float64Array => {
    const own: Float64Array =
      out !== undefined && out.length === coordinates.length
        ? out
        : new Float64Array(coordinates.length);
    own.set(known.subarray(0, first.coordinate));
    own.set(restValues.subarray(first.coordinate), first.coordinate);
    for (const [coupling, follower] of laws)
      own[follower] = followerOf(rig, coupling, follower, own)!.value;
    return own;
  };
  return {
    rig,
    leaders: [
      ...new Set(laws.flatMap(([coupling, follower]) => leadersOf(coupling, follower))),
    ].filter((one) => one < first.coordinate).sort((a, b) => a - b),
    values,
    rates: (posed, known, out) => {
      const own: Float64Array =
        out !== undefined && out.length === coordinates.length
          ? out
          : new Float64Array(coordinates.length);
      // The caller can extend rates in place. Preserve the full pose for
      // the derivatives if its storage overlaps the destination.
      const source = own.buffer === posed.buffer ? posed.slice() : posed;
      own.set(known.subarray(0, first.coordinate));
      own.fill(0, first.coordinate);
      for (const [coupling, follower] of laws)
        own[follower] = followerOf(rig, coupling, follower, source)!.slopes.reduce(
          (sum, { leader, falling, growing }) => {
            const rate: number = own[leader]!;
            return rate === 0 ? sum : sum + rate * (rate < 0 ? falling : growing);
          },
          0,
        );
      return own;
    },
    read: (posed, out): IPosedRig => {
      if (posed.frames.length === 7 * links.length) return posed;
      const own: Float64Array = values(posed.values, out?.values);
      const frames: Float64Array =
        out !== undefined && out.frames.length === 7 * links.length
          ? out.frames
          : new Float64Array(7 * links.length);
      frames.set(posed.frames);
      placeLinks(rig, own, frames, first.link, links.length - 1);
      return { values: own, frames };
    },
  };
}
