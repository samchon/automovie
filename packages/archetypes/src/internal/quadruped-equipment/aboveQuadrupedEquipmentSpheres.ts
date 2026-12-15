import type { AutoMovieArchetypeQuadrupedEquipment } from "../../animals/domestic/AutoMovieArchetypeQuadrupedEquipment";

/**
 * Support a horizontal X bridge above every sphere intersecting its footprint.
 *
 * @param spheres Additional body spheres, neutral model metres.
 * @param minimum Already admitted positive lower height from the ordinary
 *   trunk envelope, metres.
 * @param halfSpan Already admitted positive bridge half-length along X,
 *   metres.
 * @param z Already admitted fore-aft bridge plane in the neutral model,
 *   metres.
 * @param radius Already admitted positive circular bar radius, metres.
 * @param clearance Already admitted nonnegative body separation, metres.
 * @returns A conservative upper support plane, Infinity when the outward sum
 *   overflows; the caller connects the raised beam to its rails.
 */
export function aboveQuadrupedEquipmentSpheres(
  spheres: readonly AutoMovieArchetypeQuadrupedEquipment.ISphere[],
  minimum: number,
  halfSpan: number,
  z: number,
  radius: number,
  clearance: number,
): number {
  let height: number = minimum;
  if (spheres.length === 0) return height;
  const view: DataView = new DataView(new ArrayBuffer(8));
  for (const sphere of spheres) {
    const dx: number = Math.max(0, Math.abs(sphere.centre.x) - halfSpan);
    const reach: number = sphere.radius + radius + clearance;
    if (Math.hypot(dx, z - sphere.centre.z) >= reach) continue;
    let top: number = sphere.centre.y;
    for (const amount of [sphere.radius, radius, clearance])
      top = up(top + amount);
    height = Math.max(height, top);
  }
  return height;

  /**
   * Round a finite sum outward, without replacing the physical clearance by a
   * tolerance. Not `adjacentFloat64`: an overflowed sum stays Infinity and
   * the largest finite sum rounds outward into it, where the shared finite
   * stepper throws.
   */
  function up(value: number): number {
    if (Math.abs(value) === Infinity) return value;
    if (value === 0) return Number.MIN_VALUE;
    view.setFloat64(0, value, false);
    view.setBigUint64(
      0,
      view.getBigUint64(0, false) + (value > 0 ? 1n : -1n),
      false,
    );
    return view.getFloat64(0, false);
  }
}
