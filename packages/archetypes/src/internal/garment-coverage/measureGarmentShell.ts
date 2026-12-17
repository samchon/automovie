import type { IGarmentInterval } from "./IGarmentInterval";
import type { IGarmentShellBinding } from "./IGarmentShellBinding";
import type { IGarmentShellReport } from "./IGarmentShellReport";

/**
 * Compare each anchored shell vertex with its anchor point on the measured
 * skin.
 *
 * The anchor point interpolates its skin edge. Its outward direction
 * interpolates the unit normals of the edge's physical points, as smooth
 * shading does, and the gap is the vertex displacement along it. A vertex
 * farther than the maximum standoff is detached whatever its direction.
 * Positions of another length or with a nonfinite coordinate make the shell
 * malformed in this pose.
 */
export function measureGarmentShell(
  binding: IGarmentShellBinding,
  name: string,
  skin: ArrayLike<number>,
  physical: Int32Array,
  normals: Float64Array,
  layer: ArrayLike<number>,
  standoff: IGarmentInterval,
): IGarmentShellReport {
  const report: IGarmentShellReport = {
    name,
    malformed: true,
    unbound: [],
    detached: [],
    sunken: [],
    straddling: [],
    reversed: [],
    gap: null,
    distance: null,
  };
  const { count, sources, partners, blends, anchored }: IGarmentShellBinding = binding;
  if (binding.malformed || layer.length !== 3 * count) return report;
  for (let i: number = 0; i < layer.length; ++i)
    if (!Number.isFinite(layer[i])) return report;
  report.malformed = false;
  report.unbound = [...binding.unbound];
  report.straddling = [...binding.straddling];
  report.reversed = [...binding.reversed];
  let low: number = Infinity;
  let high: number = -Infinity;
  let far: number = -Infinity;
  for (let k: number = 0; k < count; ++k) {
    if (!anchored[k]) continue;
    const s: number = 3 * sources[k]!;
    const t: number = 3 * partners[k]!;
    const p: number = 3 * physical[sources[k]!]!;
    const q: number = 3 * physical[partners[k]!]!;
    const b: number = blends[k]!;
    const dx: number = layer[3 * k]! - (skin[s]! * (1 - b) + skin[t]! * b);
    const dy: number = layer[3 * k +
      1]! -
      (skin[s +
      1]! * (1 -
      b) +
      skin[t +
      1]! * b);
    const dz: number = layer[3 * k +
      2]! -
      (skin[s +
      2]! * (1 -
      b) +
      skin[t +
      2]! * b);
    const nx: number = normals[p]! * (1 - b) + normals[q]! * b;
    const ny: number = normals[p + 1]! * (1 - b) + normals[q + 1]! * b;
    const nz: number = normals[p + 2]! * (1 - b) + normals[q + 2]! * b;
    const distance: number = Math.hypot(dx, dy, dz);
    const length: number = Math.hypot(nx, ny, nz);
    const gap: number = (dx * nx + dy * ny + dz * nz) / length;
    far = Math.max(far, distance);
    if (length > 0) {
      low = Math.min(low, gap);
      high = Math.max(high, gap);
    }
    if (!(distance <= standoff.maximum)) report.detached.push(k);
    else if (!(gap >= standoff.minimum)) report.sunken.push(k);
  }
  if (far >= 0) report.distance = far;
  if (low <= high) report.gap = { minimum: low, maximum: high };
  return report;
}
