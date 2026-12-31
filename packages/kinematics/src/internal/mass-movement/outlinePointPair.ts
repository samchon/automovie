import {
  AutoMovieGeometryBinary64Operations,
  AutoMovieGeometryMath,
} from "@automovie/geometry";

import type { IBearingQuestion } from "./IBearingQuestion";
import type { ILoadPlace } from "./ILoadPlace";
import type { ILoadRegion } from "./ILoadRegion";
import { boundLoadPlaces } from "./boundLoadPlaces";

/**
 * Clip a level pair of point supports by their combined static friction.
 *
 * With no twist and shear along the line of the points, both tangential
 * forces lie along that line. If the stronger contact takes fraction s of
 * the pressure N, the available shear ranges up to N ((1-s) μ₀ + s μ₁).
 * The same fraction locates the pressure point between the two contacts.
 * Other directions and constraints still need the general cone solve.
 */
export function outlinePointPair(
  { contacts, force, twist, height, near }: IBearingQuestion,
): ILoadRegion | undefined {
  if (contacts.length !== 2 || twist !== 0 || force.y <= 0 ||
      (force.x === 0 && force.z === 0)) return undefined;
  const first = contacts[0]!;
  const last = contacts[1]!;
  if (first.friction === last.friction || contacts.some((one) =>
    !one.normal || one.normal.y !== 1 || one.normal.x !== 0 || one.normal.z !== 0 ||
    one.corners.length !== 1 || one.slides || one.passes || (one.pull ?? 0) !== 0 ||
    one.force !== null || one.most !== null || one.share !== null ||
    one.friction === null || one.friction === Infinity)) return undefined;
  const a = first.corners[0]!;
  const b = last.corners[0]!;
  // Both support readers translate to the first corner before turning.
  if (a.y !== b.y || a.x !== 0 || a.z !== 0 || (b.x === 0 && b.z === 0) ||
      AutoMovieGeometryBinary64Operations.orient2d(b.x, b.z, force.x, force.z, 0, 0) !== 0) return undefined;
  const strong = first.friction! > last.friction! ? 0 : 1;
  const low = contacts[1 - strong]!.friction! * force.y;
  const high = contacts[strong]!.friction! * force.y;
  const shear = AutoMovieGeometryMath.hypot(force.x, force.z);
  // The product of a friction and a force can overflow.
  if (shear <= low || shear > high || high === Infinity) return undefined;
  // A transverse component can disappear in the rounded norm. In that
  // case even the stronger contact alone may lack enough friction.
  const grip = contacts[strong]!.friction!;
  const excess = AutoMovieGeometryBinary64Operations.binary64SumProductsSign([
    [force.x, force.x], [force.z, force.z], [-grip, grip, force.y, force.y],
  ]);
  if (excess === undefined || excess > 0) return undefined;
  const span = AutoMovieGeometryMath.hypot(b.x, b.z);
  // If subtracting two close capacities can move the clipped endpoint
  // farther than the existing spatial rounding, defer to the cone solve.
  const width = high - low;
  if (span <= near || (8 * Number.EPSILON * high + Number.MIN_VALUE) / width * span > near)
    return undefined;
  const least = (shear - low) / width;
  const rise = (height - a.y) / force.y;
  const place = (share: number, bearers: readonly number[]): ILoadPlace => {
    const fraction = strong === 1 ? share : 1 - share;
    return { x: b.x * fraction + rise * force.x, z: b.z * fraction + rise * force.z, bearers };
  };
  const end = place(1, [strong]);
  return boundLoadPlaces(least === 1 ? [end] : [place(least, [0, 1]), end], near);
}
