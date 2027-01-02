import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { AutoMovieGeometrySolidVector } from "../../geometry/solid/AutoMovieGeometrySolidVector";
import type { ILoftComposition } from "./ILoftComposition";
import type { ILoftSolidReadCache } from "./ILoftSolidReadCache";
import { createNearestScratch } from "./createNearestScratch";
import { readLoftComposition } from "./readLoftComposition";

/** Share of the tolerance over which the surface is looked for at least. */
const LEAST: number = 1 / 64;

/** Way over the distance that is read, because a blend is steeper or flatter than a distance by a part. */
const BEYOND: number = 1.25;

/**
 * Prepare to prove how near the joined surface passes to a place.
 *
 * The surface is where the material ends. A line from a place inside to one outside
 * passes it, even where the reading of a join jumps. So two readings of opposite sign
 * prove that the surface is no farther from the first place than the second one is.
 */
export function prepareLoftReach(tree: ILoftComposition, tolerance: number): {
  /** Read a composition at a place. Null means outside by at least the limit. */
  readonly read: (
    body: ILoftComposition, place: AutoMovieVector3Tuple, limit: number,
  ) => ILoftComposition.IReading | null;
  /**
   * Distance read at a place, and the length within which the surface is proved to pass
   * it. The length is infinite where none up to the tolerance is proved.
   *
   * @param near The tree shortened for the tolerance around the place and for readings up
   *   to twice the tolerance, or null outside of it.
   * @param out Unit direction in which the material ends.
   */
  readonly reach: (
    near: ILoftComposition | null, place: AutoMovieVector3Tuple, out: AutoMovieVector3Tuple,
  ) => { readonly distance: number; readonly within: number };
} {
  const limit: number = 2 * tolerance;
  const scratch = { nearest: createNearestScratch(), hit: new Float64Array(3) };
  const cache: ILoftSolidReadCache = {
    count: 0, solids: [], frames: [], limits: [], readings: [],
    turns: [], nearests: [], clears: [], windSlot: new Float64Array(3),
  };
  const read = (
    body: ILoftComposition, [x, y, z]: AutoMovieVector3Tuple, most: number,
  ): ILoftComposition.IReading | null => {
    cache.count = 0;
    return readLoftComposition(body, x, y, z, most, undefined, false, scratch, cache);
  };
  const tell = (body: ILoftComposition, place: AutoMovieVector3Tuple, most: number): number =>
    read(body, place, most)?.distance ?? Infinity;
  return {
    read,
    reach: (near, place, out) => {
      const beside = near ? read(near, place, limit) : null;
      // Beyond the limit the shortened tree tells the side alone.
      const here: number = beside && Math.abs(beside.distance) < limit ? beside.distance : tell(tree, place, Infinity);
      const distance: number = Math.abs(here);
      const inside: boolean = here < 0;
      const first = Math.max(BEYOND * distance, LEAST * tolerance);
      if (!near || !(tolerance > 0)) return { distance, within: Infinity };
      const crosses = (direction: AutoMovieVector3Tuple, step: number): boolean => {
        const there = AutoMovieGeometrySolidVector.add(place,
          AutoMovieGeometrySolidVector.scale(direction, inside ? step : -step));
        return (tell(near, there, limit) < 0) !== inside;
      };
      for (let step = first; step > 0 && step < tolerance; step *= 2)
        if (crosses(out, step)) return { distance, within: step };
      // Near a cap the averaged face normal can graze the solid. A closest
      // surface normal gives another direction, still requiring opposite
      // signs on the composition itself before certifying a distance.
      let direction = out;
      if (!crosses(out, tolerance)) {
        if (beside?.parts.length !== 1) return { distance, within: Infinity };
        const part = beside.parts[0]!;
        const normal = AutoMovieGeometrySolidVector.unit(part.reading.normal);
        if (!normal) return { distance, within: Infinity };
        direction = part.weight < 0 ? AutoMovieGeometrySolidVector.scale(normal, -1) : normal;
        if (!crosses(direction, tolerance)) return { distance, within: Infinity };
      }
      // A witness exactly at the limit leaves no room for a face radius.
      // Keep the opposite-sign endpoint down to the ordinary probe spacing.
      let lower = 0;
      let upper = tolerance;
      while (upper - lower > LEAST * tolerance) {
        const middle = lower + (upper - lower) / 2;
        if (middle === lower || middle === upper) break;
        if (crosses(direction, middle)) upper = middle;
        else lower = middle;
      }
      return { distance, within: upper };
    },
  };
}
