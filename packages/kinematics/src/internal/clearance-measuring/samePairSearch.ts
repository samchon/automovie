import type { IAutoMovieMotionInterval } from "@automovie/interface";

import type { AutoMovieKinematicsClearanceMeasuring } from "../../services/AutoMovieKinematicsClearanceMeasuring";
import { sameInput } from "../span-recalling/sameInput";
import type { IBodyCurves } from "../staged-motion/IBodyCurves";
import { sameCurveOn } from "./sameCurveOn";

/**
 * Whether two clearance searches feed bit-for-bit identical rigs, holder chains and
 * curves to `placeUnits` and `boundApartLinks` over `interval`.
 *
 * Curves are compared only on pieces, knots and rest values observable on `interval`,
 * so edits to other intervals never invalidate unchanged searches.
 */
export function samePairSearch(
  previous: AutoMovieKinematicsClearanceMeasuring.IPairSearch | undefined,
  current: AutoMovieKinematicsClearanceMeasuring.IPairSearch | null,
  interval: IAutoMovieMotionInterval,
): boolean {
  if (previous === current) return true;
  if (!previous || !current) return false;
  if (
    previous.size !== current.size ||
    previous.paths.length !== current.paths.length
  )
    return false;
  for (let i: number = 0; i < previous.paths.length; ++i) {
    const a = previous.paths[i]!;
    const b = current.paths[i]!;
    if (a === b) continue;
    if (a.rig !== b.rig && !sameInput(a.rig, b.rig)) return false;
    if (!sameBodyCurvesOn(a.curves, b.curves, interval)) return false;
  }
  return true;
}

function sameBodyCurvesOn(
  a: IBodyCurves,
  b: IBodyCurves,
  interval: IAutoMovieMotionInterval,
): boolean {
  if (a === b) return true;
  if (
    a.body !== b.body ||
    a.holder !== b.holder ||
    a.carrier !== b.carrier ||
    a.link !== b.link ||
    !sameNumbers(a.still, b.still) ||
    !sameCurveOn(a.place, b.place, interval) ||
    !sameCurveOn(a.attitude, b.attitude, interval) ||
    a.coordinates.length !== b.coordinates.length
  )
    return false;
  for (let i: number = 0; i < a.coordinates.length; ++i)
    if (!sameCurveOn(a.coordinates[i] ?? null, b.coordinates[i] ?? null, interval))
      return false;
  const partedA = a.parted ?? EMPTY_PARTED;
  const partedB = b.parted ?? EMPTY_PARTED;
  if (partedA.length !== partedB.length) return false;
  for (let i: number = 0; i < partedA.length; ++i) {
    const one = partedA[i]!;
    const other = partedB[i]!;
    if (
      one.link !== other.link ||
      !sameCurveOn(one.place, other.place, interval) ||
      !sameCurveOn(one.attitude, other.attitude, interval)
    )
      return false;
  }
  return true;
}

const EMPTY_PARTED: readonly NonNullable<IBodyCurves["parted"]>[number][] = [];

function sameNumbers(a: Float64Array, b: Float64Array): boolean {
  if (a === b) return true;
  if (a.length !== b.length) return false;
  for (let i: number = 0; i < a.length; ++i)
    if (!Object.is(a[i], b[i])) return false;
  return true;
}
