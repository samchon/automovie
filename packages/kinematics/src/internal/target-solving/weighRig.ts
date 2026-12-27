import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieResolvedRig,
  IAutoMovieRigComfort,
} from "@automovie/interface";

import { comfortOf } from "../joint-keeping/comfortOf";
import { carriedReaches } from "../rig-asking/carriedReaches";
import type { IRigWeight } from "./IRigWeight";

/**
 * Weigh the freedoms of a rig against each other.
 *
 * A turn that several joints share is one freedom, so it costs the same however finely it is cut. A
 * shift costs as much as the turn that moves the farthest site by as many metres.
 */
export function weighRig(rig: IAutoMovieResolvedRig): IRigWeight {
  const turn: number = meanComfort(rig);
  const reach: number = reachOf(rig);
  const shift: number = turn / (reach * reach);
  return {
    turn,
    shift,
    coordinates: Float64Array.from(
      rig.coordinates,
      ({ unit }, coordinate) => (unit === "deg" ? turn : shift) * sharesOf(rig, coordinate),
    ),
  };
}

/**
 * How many times the cost of one freedom a part of a shared turn has, so that all parts
 * together cost as much as one: with parts `s` of the whole and the cost `c` for each,
 * the sum of `c s²` is to be one.
 */
function sharesOf(rig: IAutoMovieResolvedRig, coordinate: number): number {
  for (const { coordinates, shares } of rig.shares) {
    if (!coordinates.includes(coordinate)) continue;
    const parts: readonly number[] = shares === null
      ? Array.from(coordinates, () => 1 / coordinates.length)
      : [...shares];
    return 1 / parts.reduce((sum, part) => sum + part * part, 0);
  }
  return 1;
}

/** Mean comfort of the turning freedoms of a rig, or 1 when it states none. */
function meanComfort(rig: IAutoMovieResolvedRig): number {
  const stated: readonly number[] = rig.coordinates.flatMap((
    { unit },
    coordinate,
  ): readonly number[] => {
    const comfort: IAutoMovieRigComfort | null = unit === "deg" ? comfortOf(rig, coordinate) : null;
    if (comfort === null) return [];
    if (comfort.type === "square") return [(comfort.below + comfort.above) / 2];
    const first = comfort.rows[0]!;
    const last = comfort.rows.at(-1)!;
    // The slope of a square grows by twice its number for each radian.
    return [(last.slope - first.slope) / (2 * AutoMovieGeometryMath.radians(last.at - first.at))];
  });
  const sum: number = stated.reduce((all, one) => all + one, 0);
  return sum > 0 ? sum / stated.length : 1;
}

/** Greatest sum of joint distances from the root to a site, metres. */
function reachOf(rig: IAutoMovieResolvedRig): number {
  const reach: number = carriedReaches(rig)[0]!;
  // A body without any extent turns and shifts alike.
  return reach > 0 ? reach : 1;
}
