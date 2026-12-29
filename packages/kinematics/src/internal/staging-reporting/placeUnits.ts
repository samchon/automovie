import type {
  IAutoMovieMotionInterval,
  IAutoMovieRigSolid,
  IAutoMovieStagedMotion,
} from "@automovie/interface";
import {
  AutoMoviePhysicsClearancePreparing,
  type AutoMoviePhysicsClearanceProof,
} from "@automovie/physics";

import { prepareTravel } from "../staged-motion/prepareTravel";
import type { IPlacedUnits } from "./IPlacedUnits";
import type { ISolidUnit } from "./ISolidUnit";
import type { IUnitShapes } from "./IUnitShapes";
import { prepareShapes } from "./prepareShapes";

/** Place and attitude of a unit that is nowhere. */
const ORIGIN: readonly number[] = [0, 0, 0, 0, 0, 0, 1];

/** A link that nothing carries. */
const NOWHERE = { parent: -1, line: null };

/**
 * Prepare units of solids over a time in which no body changes its holder.
 *
 * Each unit is a link of its own that rests on the real one. So the solids of one link that
 * something tells apart are tested apart, and two units are seen from the last real link that
 * carries both. A unit whose body has no known way stands empty in the world and says why.
 *
 * @param shapes What `prepareShapes` keeps of the solids, where units are placed more than once.
 */
export function placeUnits(
  motion: IAutoMovieStagedMotion,
  units: readonly ISolidUnit[],
  interval: IAutoMovieMotionInterval,
  { proveOver, shapeOf }: IUnitShapes = prepareShapes(),
): IPlacedUnits {
  const bodies: Int32Array = Int32Array.from(
    new Set(units.map(({ body }) => body)),
  );
  const askedLinks: Map<number, Set<number>> = new Map();
  for (let i: number = 0; i < units.length; ++i) {
    const { body, link } = units[i]!;
    let set = askedLinks.get(body);
    if (set === undefined) {
      set = new Set();
      askedLinks.set(body, set);
    }
    set.add(link);
  }
  const travel = prepareTravel(
    {
      movement: { type: "motion", motion },
      bodies,
      interval,
    },
    "units",
    askedLinks,
  );
  const { bend, breaks, first, jumps, links, placeAt, shapes: travelShapes, vary } = travel.value;
  const count: number = links.length;
  const parents: readonly number[] = units.map(
    ({ body, link }) => (first[body]! < 0 ? -1 : first[body]! + link),
  );
  const reason: string = travel.success ? "" : travel.errors[0]!.reason;
  const joined: AutoMoviePhysicsClearancePreparing.IPrepared = AutoMoviePhysicsClearancePreparing.join({
    parts: [
      prepareEmpty(links),
      ...units.map((unit, number) => (parents[number]! < 0 ? prepareEmpty([NOWHERE]) : shapeOf(unit))),
    ],
  });
  const prepared: AutoMoviePhysicsClearancePreparing.IPrepared = {
    ...joined,
    links: joined.links.map((link, number) => (number < count
      ? link
      : { ...link, parent: parents[number - count]! })),
  };
  const unitShapes: AutoMoviePhysicsClearanceProof.IShapes | undefined =
    travelShapes === undefined
      ? undefined
      : buildUnitShapes(travelShapes, units, parents, count);
  return {
    bodies: prepared,
    prove: proveOver(prepared),
    slots: units.map((_, unit) => count + unit),
    missing: parents.map((parent) => (parent < 0 ? reason : null)),
    breaks,
    knots: travel.value.knots,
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
    ...(unitShapes !== undefined && { shapes: unitShapes }),
  };
}

function buildUnitShapes(
  travelShapes: AutoMoviePhysicsClearanceProof.IShapes,
  units: readonly ISolidUnit[],
  parents: readonly number[],
  count: number,
): AutoMoviePhysicsClearanceProof.IShapes {
  const splitFilters: (ReadonlySet<string> | null)[] = units.map((unit) =>
    unit.split ? new Set(unit.solids.map((s) => s.id)) : null,
  );
  const splitCaches: (Map<readonly IAutoMovieRigSolid[], readonly IAutoMovieRigSolid[]> | null)[] =
    splitFilters.map((filter) => (filter ? new Map() : null));
  const MAX_SPLIT_CACHE: number = 64;
  return {
    solids(link: number, at: Float64Array): readonly IAutoMovieRigSolid[] | null {
      const unitIndex: number = link - count;
      if (unitIndex < 0 || unitIndex >= units.length) return null;
      const parent: number = parents[unitIndex]!;
      if (parent < 0) return null;
      const raw = travelShapes.solids(parent, at);
      if (raw === null) return null;
      const filter = splitFilters[unitIndex]!;
      if (filter === null) return raw;
      const cache = splitCaches[unitIndex]!;
      const cached = cache.get(raw);
      if (cached !== undefined) return cached;
      const filtered: readonly IAutoMovieRigSolid[] = raw.filter((s) => filter.has(s.id));
      if (cache.size >= MAX_SPLIT_CACHE) {
        const oldest = cache.keys().next().value;
        if (oldest !== undefined) cache.delete(oldest);
      }
      cache.set(raw, filtered);
      return filtered;
    },
    change(link: number, from: Float64Array, to: Float64Array): number {
      const unitIndex: number = link - count;
      if (unitIndex < 0 || unitIndex >= units.length) return 0;
      const parent: number = parents[unitIndex]!;
      return parent < 0 ? 0 : travelShapes.change(parent, from, to);
    },
  };
}

/** Prepare links that have no solids of their own. */
function prepareEmpty(
  links: readonly Pick<AutoMoviePhysicsClearancePreparing.ILink, "line" | "parent">[],
): AutoMoviePhysicsClearancePreparing.IPrepared {
  return AutoMoviePhysicsClearancePreparing.prepare({
    links: links.map((link) => ({ ...link, solids: [] })),
  }).value;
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
