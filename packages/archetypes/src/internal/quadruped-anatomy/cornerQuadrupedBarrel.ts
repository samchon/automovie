import type { IQuadrupedBarrelSection } from "./IQuadrupedBarrelSection";
import type { IQuadrupedBarrelWrap } from "./IQuadrupedBarrelWrap";

/**
 * Where two tangents of the section's parallel curve meet: the corner of a
 * straight-strapped polygon whose sides touch that curve, so each side keeps
 * its offset outside the surface.
 *
 * A tangent line of the parallel curve at parametric angle `t` is the
 * ellipse's own, moved out by the offset: `b cos t · x + a sin t · y = a b +
 * by · N(t)`, with `N(t) = √(b² cos² t + a² sin² t)` (the support function of
 * an ellipse).
 *
 * @param section The section, as for `wrap`.
 * @param from The first tangent's parametric angle, radians.
 * @param to The second tangent's parametric angle, radians.
 * @param by The offset outside the surface, metres.
 * @returns The corner's lateral and second coordinates about the centre.
 */
export function cornerQuadrupedBarrel(
  section: IQuadrupedBarrelSection,
  from: number,
  to: number,
  by: number,
): IQuadrupedBarrelWrap {
  const a: number = section.halfWidth;
  const b: number = section.halfDepth;
  function line(t: number): [number, number, number] {
    const c: number = Math.cos(t);
    const s: number = Math.sin(t);
    return [b * c, a * s, a * b + by * Math.hypot(b * c, a * s)];
  }
  const [p, q, r]: [number, number, number] = line(from);
  const [u, w, z]: [number, number, number] = line(to);
  const determinant: number = p * w - q * u;
  return {
    across: (r * w - q * z) / determinant,
    along: (p * z - r * u) / determinant,
  };
}
