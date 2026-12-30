import type { IAutoMovieStagedCurve } from "@automovie/interface";

import type { IMassStretch } from "./IMassStretch";
import type { IMovingContact } from "./IMovingContact";
import { listCurveKnots } from "./listCurveKnots";
import { sortSeconds } from "./sortSeconds";
import { takeContactCurves } from "./takeContactCurves";

/**
 * Share the clocks of the pressure fit, the base and the recorded mass.
 *
 * Keep calculated knots unmerged until each consumer adds its own curves.
 * A varying law can have no internal cuts at all. Clock proximity alone
 * cannot remove a change in a prescribed load or a change of placement.
 */
export function listPressureCuts(
  { begin, end, source: { contacts, applied } }: IMassStretch,
  _near: number,
): IPressureCuts | null {
  const cuts: number[] = [];
  const calculated: number[] = [];
  const inside = (second: number): boolean => begin < second && second < end;
  // A repeated curve can have more knots than a variadic call can take.
  const append = (
    target: number[],
    curve: IAutoMovieStagedCurve,
    from: number = begin,
    to: number = end,
  ): void => {
    for (const second of listCurveKnots(curve, from, to))
      if (inside(second)) target.push(second);
  };
  let active = false;
  for (const contact of contacts as readonly IMovingContact[]) {
    for (const motion of contact.patches?.motions ?? [contact.moves]) {
      if (!motion) continue;
      active = true;
      const { place, attitude } = motion;
      if (place) append(calculated, place);
      // A fitted turn and its translation share the same time grid.
      if (attitude && (attitude.times !== place?.times ||
        (attitude.repeats?.count ?? 1) !== (place?.repeats?.count ?? 1)))
        append(calculated, attitude);
    }
    if (!contact.load && !contact.slides?.length && !contact.passes) continue;
    const { load, slid, passed } = takeContactCurves(contact);
    for (const curve of [load, passed?.along, passed?.least, passed?.most]) {
      if (!curve) continue;
      active = true;
      append(cuts, curve);
    }
    for (const { interval, against } of slid) {
      if (interval.end <= begin || interval.start >= end) continue;
      active = true;
      if (inside(interval.start)) cuts.push(interval.start);
      if (inside(interval.end)) cuts.push(interval.end);
      append(cuts, against, Math.max(begin, interval.start), Math.min(end, interval.end));
    }
  }
  for (const { force, moment, at } of applied) {
    active = true;
    for (const curve of [force, moment, at])
      if (curve) append(calculated, curve);
  }
  if (!active) return null;
  const stated: readonly number[] = sortSeconds(cuts, 0);
  return {
    stated,
    found: calculated,
    active: calculated.length ? sortSeconds([...stated, ...calculated], 0) : stated,
  };
}

interface IPressureCuts {
  /** The declared force and slip boundaries that interpolation cannot remove. */
  readonly stated: readonly number[];
  /** Unmerged curve knots from the applied loads and moving footprints. */
  readonly found: readonly number[];
  /** Internal nodes at which both sides of the pressure must be checked. */
  readonly active: readonly number[];
}
