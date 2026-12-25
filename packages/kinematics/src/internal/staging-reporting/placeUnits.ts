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
 * something tells apart are tested apart. A unit whose body has no known way stands empty in the
 * world and says why.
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
  const { first, knots, links, place, bend } = travel.value;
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
  const secondBuf: Float64Array = new Float64Array(1);
  const bentBuf: Float64Array = new Float64Array(4 * count);
  let lastFrom: number = Number.NaN;
  let lastTo: number = Number.NaN;
  const balls: Float64Array = prepared.value.balls;
  const unitReach: Float64Array = new Float64Array(units.length);
  for (let u: number = 0; u < units.length; ++u) {
    const off: number = 4 * (count + u);
    const r: number = balls[off + 3]!;
    if (Number.isFinite(r)) {
      const bx: number = balls[off]!;
      const by: number = balls[off + 1]!;
      const bz: number = balls[off + 2]!;
      unitReach[u] = Math.sqrt(bx * bx + by * by + bz * bz) + r;
    } else {
      unitReach[u] = Infinity;
    }
  }
  const maxSpeed = (unit: number, from: number, to: number): number => {
    const parent: number = parents[unit]!;
    if (parent < 0) return 0;
    if (from !== lastFrom || to !== lastTo) {
      bend(from, to, bentBuf);
      lastFrom = from;
      lastTo = to;
    }
    let still: boolean = true;
    for (let k: number = parent; k >= 0; k = links[k]!.parent) {
      if (bentBuf[4 * k]! > 0 || bentBuf[4 * k + 2]! > 0) {
        still = false;
        break;
      }
    }
    if (still) return 0;
    if (links[parent]!.parent < 0) {
      const lin: number = bentBuf[4 * parent]!;
      const ang: number = bentBuf[4 * parent + 2]!;
      return ang === 0 ? lin : lin + ang * unitReach[unit]!;
    }
    return Infinity;
  };
  return {
    bodies: prepared.value,
    slots: units.map((_, unit) => count + unit),
    missing: parents.map((parent) => (parent < 0 ? reason : null)),
    knots,
    maxSpeed,
    place: (second, out) => {
      secondBuf[0] = second;
      place(secondBuf, out);
      for (let unit: number = 0; unit < parents.length; ++unit) {
        const parent: number = parents[unit]!;
        if (parent < 0) out.set(ORIGIN, 7 * (count + unit));
        else out.copyWithin(7 * (count + unit), 7 * parent, 7 * parent + 7);
      }
    },
  };
}
