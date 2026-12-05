import type { IQuadrupedBarrelSection } from "./IQuadrupedBarrelSection";
import type { IQuadrupedBarrelWrap } from "./IQuadrupedBarrelWrap";
import { QUADRUPED_BARREL_NEWTON } from "./QUADRUPED_BARREL_NEWTON";

/**
 * The parametric angle at which a tangent from an outside point touches the
 * section's parallel curve: Newton's iteration on the tangent line's equation
 * (see `corner`) from a nearby guess, which picks the root.
 *
 * @param section The section, as for `wrap`.
 * @param point The outside point's lateral and second coordinates.
 * @param by The parallel curve's offset outside the surface, metres.
 * @param guess A parametric angle near the wanted tangent, radians.
 * @returns The tangent's parametric angle, radians.
 */
export function tangentQuadrupedBarrel(
  section: IQuadrupedBarrelSection,
  point: IQuadrupedBarrelWrap,
  by: number,
  guess: number,
): number {
  const a: number = section.halfWidth;
  const b: number = section.halfDepth;
  let t: number = guess;
  for (let k: number = 0; k < QUADRUPED_BARREL_NEWTON; k++) {
    const c: number = Math.cos(t);
    const s: number = Math.sin(t);
    const n: number = Math.hypot(b * c, a * s);
    const value: number =
      b * c * point.across + a * s * point.along - a * b - by * n;
    const slope: number =
      -b * s * point.across +
      a * c * point.along -
      (by * (a * a - b * b) * s * c) / n;
    t -= value / slope;
  }
  return t;
}
