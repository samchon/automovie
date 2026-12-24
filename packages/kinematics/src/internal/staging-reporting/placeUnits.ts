import type {
  IAutoMovieMotionInterval,
  IAutoMovieStagedMotion,
} from "@automovie/interface";
import { AutoMoviePhysicsClearancePreparing } from "@automovie/physics";

import { AutoMovieKinematicsLinkTravel } from "../../services/AutoMovieKinematicsLinkTravel";
import type { IPlacedUnits } from "./IPlacedUnits";
import type { ISolidUnit } from "./ISolidUnit";

/** Place and attitude of a unit that is nowhere. */
const ORIGIN: readonly number[] = [0, 0, 0, 0, 0, 0, 1];

/**
 * Prepare units of solids over a time in which no body changes its holder.
 *
 * Each unit is a link of its own that rests on the real one. So the solids of one link that
 * something tells apart are tested apart, and the way of the real link bounds them all. A
 * unit whose body has no known way stands empty in the world and says why. One with a broken
 * solid is named by the preparation, and the proof answers `untested` for its pairs alone.
 */
export function placeUnits(
  motion: IAutoMovieStagedMotion,
  units: readonly ISolidUnit[],
  interval: IAutoMovieMotionInterval,
): IPlacedUnits {
  const bodies: Int32Array = Int32Array.from(
    new Set(units.map(({ body }) => body)),
  );
  const travel = AutoMovieKinematicsLinkTravel.prepare({
    movement: { type: "motion", motion },
    bodies,
    interval,
  });
  const { bend, first, jumps, links, place, vary } = travel.value;
  const count: number = links.length;
  const parents: readonly number[] = units.map(
    ({ body, link }) => (first[body]! < 0 ? -1 : first[body]! + link),
  );
  const reason: string = travel.success ? "" : travel.errors[0]!.reason;
  const prepared = AutoMoviePhysicsClearancePreparing.prepare({
    links: [
      ...links.map((link) => ({ ...link, solids: [] })),
      ...units.map(({ solids }, unit) => ({ parent: parents[unit]!, line: null, solids: parents[unit]! < 0 ? [] : solids })),
    ],
  });
  return {
    bodies: prepared.value,
    slots: units.map((_, unit) => count + unit),
    missing: parents.map((parent) => (parent < 0 ? reason : null)),
    jumps: [...jumps].filter((second) => second > interval.start && second < interval.end),
    place: (at, out) => {
      place(at, out);
      for (const [unit, parent] of parents.entries())
        if (parent < 0) out.set(ORIGIN, 7 * (count + unit));
        else out.copyWithin(7 * (count + unit), 7 * parent, 7 * parent + 7);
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
