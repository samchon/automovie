import { AutoMoviePhysicsClearancePreparing } from "@automovie/physics";
import type { IAutoMovieMotionInterval, IAutoMovieStagedMotion } from "@automovie/interface";

import { AutoMovieKinematicsLinkTravel } from "../../services/AutoMovieKinematicsLinkTravel";
import { openMeasure } from "../motion-measuring/openMeasure";
import type { IPlacedUnits } from "./IPlacedUnits";
import type { ISolidUnit } from "./ISolidUnit";

/**
 * Prepare units of solids over a time in which no body changes its holder.
 *
 * Each unit is a link of its own that rests on the real one. So the solids of one link that
 * something tells apart are tested apart, and the way of the real link bounds them all.
 *
 * @returns What is missing where the movement cannot be bounded.
 */
export function placeUnits(motion: IAutoMovieStagedMotion, units: readonly ISolidUnit[], interval: IAutoMovieMotionInterval): IPlacedUnits | string {
  const bodies: Int32Array = Int32Array.from(new Set(units.map(({ body }) => body)));
  const travel = AutoMovieKinematicsLinkTravel.prepare({ movement: { type: "motion", motion }, bodies, interval });
  if (!travel.success) return openMeasure(travel).missing;
  const { bend, first, jumps, links, place, vary } = travel.value;
  const count: number = links.length;
  const parents: readonly number[] = units.map(({ body, link }) => first[body]! + link);
  const prepared = AutoMoviePhysicsClearancePreparing.prepare({
    links: [
      ...links.map((link) => ({ ...link, solids: [] })),
      ...units.map(({ solids }, unit) => ({ parent: parents[unit]!, line: null, solids })),
    ],
  });
  if (!prepared.success) return openMeasure(prepared).missing;
  return {
    bodies: prepared.value,
    slots: units.map((_, unit) => count + unit),
    jumps: [...jumps].filter((second) => second > interval.start && second < interval.end),
    place: (at, out) => {
      place(at, out);
      for (const [unit, parent] of parents.entries()) out.copyWithin(7 * (count + unit), 7 * parent, 7 * parent + 7);
    },
    vary: (from, to, out) => {
      vary(from, to, out);
      out.fill(0, 3 * count);
    },
    bend: (from, to, out) => {
      bend(from, to, out);
      out.fill(0, 4 * count);
    },
  };
}
