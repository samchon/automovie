import type {
  IAutoMovieMotionInterval,
  IAutoMovieStagedMotion,
} from "@automovie/interface";
import { AutoMoviePhysicsClearancePreparing } from "@automovie/physics";

import { prepareTravel } from "../staged-motion/prepareTravel";
import type { IPlacedUnits } from "./IPlacedUnits";
import type { ISolidUnit } from "./ISolidUnit";

/** Place and attitude of a unit that is nowhere. */
const ORIGIN: readonly number[] = [0, 0, 0, 0, 0, 0, 1];

/**
 * Prepare units of solids over a time in which no body changes its holder.
 *
 * Each unit is a link of its own that rests on the real one. So the solids of one link that
 * something tells apart are tested apart, and two units are seen from the last real link that
 * carries both. A unit whose body has no known way stands empty in the world and says why.
 */
export function placeUnits(
  motion: IAutoMovieStagedMotion,
  units: readonly ISolidUnit[],
  interval: IAutoMovieMotionInterval,
): IPlacedUnits {
  const bodies: Int32Array = Int32Array.from(
    new Set(units.map(({ body }) => body)),
  );
  const travel = prepareTravel({
    movement: { type: "motion", motion },
    bodies,
    interval,
  }, "units");
  const { bend, breaks, first, jumps, links, placeAt, vary } = travel.value;
  const count: number = links.length;
  const parents: readonly number[] = units.map(
    ({ body, link }) => (first[body]! < 0 ? -1 : first[body]! + link),
  );
  const reason: string = travel.success ? "" : travel.errors[0]!.reason;
  const prepared = AutoMoviePhysicsClearancePreparing.prepare({
    links: [
      ...links.map((link) => ({ ...link, solids: [] })),
      ...units.map(({ solids }, unit) => ({
        parent: parents[unit]!,
        line: null,
        solids: parents[unit]! < 0 ? [] : solids,
      })),
    ],
  });
  return {
    bodies: prepared.value,
    slots: units.map((_, unit) => count + unit),
    missing: parents.map((parent) => (parent < 0 ? reason : null)),
    breaks,
    place: (second, side, out) => {
      placeAt(second, side, out);
      for (let unit: number = 0; unit < parents.length; ++unit) {
        const parent: number = parents[unit]!;
        if (parent < 0) out.set(ORIGIN, 7 * (count + unit));
        else out.copyWithin(7 * (count + unit), 7 * parent, 7 * parent + 7);
      }
    },
    vary,
    bend: (from, to, out) => {
      if (hasInside(jumps, from, to)) out.fill(Infinity);
      else bend(from, to, out);
    },
  };
}

/** Whether one of some rising seconds lies between two others. */
function hasInside(seconds: Float64Array, from: number, to: number): boolean {
  let low: number = 0;
  let high: number = seconds.length;
  while (low < high) {
    const middle: number = (low + high) >>> 1;
    if (seconds[middle]! <= from) low = middle + 1;
    else high = middle;
  }
  return low < seconds.length && seconds[low]! < to;
}
