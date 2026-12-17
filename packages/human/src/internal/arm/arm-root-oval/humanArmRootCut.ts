import type { IHumanArmRootCut } from "./IHumanArmRootCut";

/**
 * Factor the horizontal cut once for all stations of the root.
 *
 * Derived from the perpendicular distance to a line. With horizontal drift
 * a = (u, v) per unit descent, the squared support along n is nᵀ(I + aaᵀ)n
 * for unit radius. Factor I + aaᵀ as B Bᵀ with upper triangular B so its
 * second column reaches the lateral extreme. This also handles vertical arms.
 * See Eberly, Geometric Tools, IntrPlane3Cylinder3.h, cylinder equation.
 *
 * @throws {RangeError} If the axis cannot define a finite descending section.
 */
export function humanArmRootCut(
  humerus: readonly [number, number, number],
): IHumanArmRootCut {
  const [x, y, z] = humerus;
  const forward: number = x / -y;
  const lateral: number = z / -y;
  const stretch: number = Math.hypot(1, lateral);
  const breadth: number = Math.hypot(1, forward);
  if (
    !(y <
    0) ||
    !Number.isFinite(y) ||
    !Number.isFinite(stretch) ||
    !Number.isFinite(breadth)
  )
    throw new RangeError("A humerus needs a finite downward axis and finite horizontal drift");
  return {
    forward,
    lateral,
    stretch,
    breadth,
    skew: forward * (lateral / stretch),
    halfChord: Math.hypot(1, forward / stretch),
  };
}
