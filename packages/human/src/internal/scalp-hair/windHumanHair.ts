import type { IHumanHairHelix } from "./IHumanHairHelix";
import { easeHumanHair as ease } from "./easeHumanHair";

/**
 * Wind a helix about one hair. It opens over the first quarter and leaves the
 * root in place.
 *
 * @reference charbaby src/charbaby/hair/procedural_corpus.py at 047e164d (MIT),
 *   `generate_procedural_groom`: its curl step.
 */
export function windHumanHair(
  positions: Float64Array,
  start: number,
  points: number,
  helix: IHumanHairHelix,
  phase: number,
): void {
  const line: Float64Array = positions.slice(start, start + 3 * points);
  let arc: number = 0;
  for (let k: number = 1; k < points; ++k) {
    const x: number = line[3 * k]! - line[3 * k - 3]!;
    const y: number = line[3 * k + 1]! - line[3 * k - 2]!;
    const z: number = line[3 * k + 2]! - line[3 * k - 1]!;
    const step: number = Math.hypot(x, y, z) || 1;
    arc += step;
    // Two normals of the tangent, from the axis it leans on least.
    const upright: boolean = Math.abs(x) <= 0.85 * step;
    let ax: number = upright ? 0 : -z;
    let ay: number = upright ? z : 0;
    let az: number = upright ? -y : x;
    const size: number = Math.hypot(ax, ay, az) || 1;
    ax /= size;
    ay /= size;
    az /= size;
    const turn: number = 2 * Math.PI * arc / helix.pitch + phase;
    const amplitude: number = helix.radius * ease(0, 0.25, k / (points - 1));
    const c: number = amplitude * Math.cos(turn);
    const s: number = amplitude * Math.sin(turn) / step;
    positions[start + 3 * k]! += c * ax + s * (y * az - z * ay);
    positions[start + 3 * k + 1]! += c * ay + s * (z * ax - x * az);
    positions[start + 3 * k + 2]! += c * az + s * (x * ay - y * ax);
  }
}
