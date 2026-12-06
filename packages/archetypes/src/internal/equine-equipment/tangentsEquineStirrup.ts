import type { IEquineStirrupSection } from "./IEquineStirrupSection";

import { EQUINE_STIRRUP_LEATHER_RADIUS } from "./EQUINE_STIRRUP_LEATHER_RADIUS";

/**
 * Outer tangent polygon for a circular span. Every straight segment stays
 * outside the circle; each corner overhang is at most the leather radius.
 * @param radius The circle's radius, metres.
 * @param from The span's start angle, radians.
 * @param to Its end angle, radians.
 * @returns The polygon's points, on the circle at both ends.
 */
export function tangentsEquineStirrup(
  radius: number,
  from: number,
  to: number,
): IEquineStirrupSection[] {
  const segments: number = Math.ceil(
    Math.abs(to - from) /
      (2 * Math.acos(radius / (radius + EQUINE_STIRRUP_LEATHER_RADIUS))),
  );
  const points: IEquineStirrupSection[] = [];
  function polar(distance: number, angle: number): IEquineStirrupSection {
    return {
      x: distance * Math.cos(angle),
      y: distance * Math.sin(angle),
    };
  }
  const step: number = (to - from) / segments;
  const corner: number = radius / Math.cos(step / 2);
  points.push(polar(radius, from));
  for (let index: number = 0; index < segments; ++index)
    points.push(polar(corner, from + (index + 0.5) * step));
  points.push(polar(radius, to));
  return points;
}
