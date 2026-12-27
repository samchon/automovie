import type { IModelForm } from "./IModelForm";

/**
 * The volume, centroid and moments of a bar of elliptical section along local Y with half
 * an ellipsoid on each end, exact whatever facets draw it.
 *
 * @param across Semi-axis along X.
 * @param along Semi-axis along Z.
 * @param domes Depths of the half ellipsoids below and above the bar.
 */
export function ovalMatter(
  across: number,
  along: number,
  span: number,
  domes: readonly [below: number, above: number],
): Pick<IModelForm, "volume" | "centroid" | "unit" | "inertiaRotation"> {
  const area: number = Math.PI * across * along;
  let volume: number = area * span;
  let first: number = 0;
  let upright: number = volume * span * span / 12;
  /** What the section spreads in units of its semi-axes squared. */
  let level: number = volume / 4;
  for (const [i, depth] of domes.entries()) {
    const own: number = 2 / 3 * area * depth;
    volume += own;
    first += (i === 0 ? -1 : 1) * own * (span / 2 + 3 * depth / 8);
    upright += own * (span * span / 4 + 3 * span * depth / 8 + depth * depth / 5);
    level += own / 5;
  }
  const y: number = first / volume;
  const up: number = upright / volume - y * y;
  const x: number = across * across * level / volume;
  const z: number = along * along * level / volume;
  return {
    volume,
    centroid: { x: 0, y, z: 0 },
    unit: { x: up + z, y: x + z, z: x + up },
    inertiaRotation: { x: 0, y: 0, z: 0, w: 1 },
  };
}
