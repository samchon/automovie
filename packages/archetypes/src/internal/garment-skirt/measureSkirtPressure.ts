import type { AutoMovieArchetypeSkirt as Skirt } from "../../garment/AutoMovieArchetypeSkirt";
import type { ISkirtPlane } from "./ISkirtPlane";

/**
 * Distribute each contact load by its frozen material coordinates.
 * Integrating a linear hat function over an incident triangle gives
 * one third of its area, as in IPC Toolkit's vertex area quadrature.
 * Use the current sheet to express load per deformed square metre.
 */
export function measureSkirtPressure(
  indices: readonly number[],
  positions: Float64Array,
  columns: number,
  planes: readonly ISkirtPlane[],
  reactions: Float64Array,
): Skirt.IPressure | undefined {
  const loads = new Float64Array(positions.length / 3);
  for (const [i, amount] of reactions.entries()) {
    if (amount === 0) continue;
    if (!(amount > 0 && Number.isFinite(amount))) return undefined;
    const { corners, weights } = planes[i]!;
    for (let k: number = 0; k < 3; ++k)
      loads[corners[k]!]! += amount * weights![k]!;
  }
  const areas = new Float64Array(loads.length);
  for (let i: number = 0; i < indices.length; i += 3) {
    const a = indices[i]!;
    const b = indices[i + 1]!;
    const c = indices[i + 2]!;
    if (!loads[a] && !loads[b] && !loads[c]) continue;
    const x = positions[3 * b]! - positions[3 * a]!;
    const y = positions[3 * b + 1]! - positions[3 * a + 1]!;
    const z = positions[3 * b + 2]! - positions[3 * a + 2]!;
    const u = positions[3 * c]! - positions[3 * a]!;
    const v = positions[3 * c + 1]! - positions[3 * a + 1]!;
    const w = positions[3 * c + 2]! - positions[3 * a + 2]!;
    const share = Math.hypot(y * w - z * v, z * u - x * w, x * v - y * u) / 6;
    areas[a]! += share;
    areas[b]! += share;
    areas[c]! += share;
  }
  let force = 0;
  let area = 0;
  let peak = 0;
  let particle = -1;
  for (let i: number = columns; i < loads.length; ++i) {
    if (loads[i] === 0) continue;
    const value = loads[i]! / areas[i]!;
    if (!(value > 0 && Number.isFinite(value))) return undefined;
    force += loads[i]!;
    area += areas[i]!;
    if (value > peak) {
      peak = value;
      particle = i;
    }
  }
  if (particle < 0 || !Number.isFinite(force) || !Number.isFinite(area))
    return undefined;
  return { force, area, mean: force / area, peak, particle };
}
