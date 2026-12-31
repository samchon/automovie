import type { AutoMovieGeometryGroundImprint } from "../../space/AutoMovieGeometryGroundImprint";
import { powerOfTwo } from "../binary64/binary64Operations/powerOfTwo";
import { orient2d } from "../binary64/orient2d";

/**
 * Lowest height of a body over each lattice point that lies under it, by the
 * lattice numbers along x and then z. A point on the border of a triangle counts,
 * so no gap opens between two triangles.
 */
export function readLowerSide(
  surface: AutoMovieGeometryGroundImprint.ISurface,
  spacing: number,
): Map<number, Map<number, number>> {
  const { positions, indices }: AutoMovieGeometryGroundImprint.ISurface = surface;
  // Safe lattice indices add at most 53 bits to each factor of a projected area.
  const scale: number = spacing > powerOfTwo(440) ? powerOfTwo(-600)
    : spacing < powerOfTwo(-480) ? powerOfTwo(600) : 1;
  const lower: Map<number, Map<number, number>> = new Map();
  for (let i: number = 0; i < indices.length; i += 3) {
    const a: number = indices[i]! * 3;
    const b: number = indices[i + 1]! * 3;
    const c: number = indices[i + 2]! * 3;
    const ax: number = positions[a]!;
    const az: number = positions[a + 2]!;
    const bx: number = positions[b]!;
    const bz: number = positions[b + 2]!;
    const cx: number = positions[c]!;
    const cz: number = positions[c + 2]!;
    const area: number = orient2d(ax, az, bx, bz, cx, cz);
    // A triangle that stands upright covers no column.
    if (area === 0) continue;
    const way: number = Math.sign(area);
    const left: number = Math.ceil(Math.min(ax, bx, cx) / spacing);
    const right: number = Math.floor(Math.max(ax, bx, cx) / spacing);
    const near: number = Math.ceil(Math.min(az, bz, cz) / spacing);
    const far: number = Math.floor(Math.max(az, bz, cz) / spacing);
    if (
      !Number.isSafeInteger(left) ||
      !Number.isSafeInteger(right) ||
      !Number.isSafeInteger(near) ||
      !Number.isSafeInteger(far) ||
      !Number.isSafeInteger(right + 1) ||
      !Number.isSafeInteger(far + 1)
    )
      throw new RangeError("Surface lattice indices exceed safe integer range");
    if (left > right || near > far) continue;
    let ay: number | undefined;
    let by: number | undefined;
    let cy: number | undefined;
    for (let x: number = left; x <= right; ++x) {
      const px: number = x * spacing;
      let zMin: number = Infinity;
      let zMax: number = -Infinity;
      if ((ax <= px && px <= bx) || (bx <= px && px <= ax)) {
        if (ax === bx) {
          zMin = Math.min(zMin, az, bz);
          zMax = Math.max(zMax, az, bz);
        } else {
          const zHit: number = az + ((px - ax) / (bx - ax)) * (bz - az);
          zMin = Math.min(zMin, zHit);
          zMax = Math.max(zMax, zHit);
        }
      }
      if ((bx <= px && px <= cx) || (cx <= px && px <= bx)) {
        if (bx === cx) {
          zMin = Math.min(zMin, bz, cz);
          zMax = Math.max(zMax, bz, cz);
        } else {
          const zHit: number = bz + ((px - bx) / (cx - bx)) * (cz - bz);
          zMin = Math.min(zMin, zHit);
          zMax = Math.max(zMax, zHit);
        }
      }
      if ((cx <= px && px <= ax) || (ax <= px && px <= cx)) {
        if (cx === ax) {
          zMin = Math.min(zMin, cz, az);
          zMax = Math.max(zMax, cz, az);
        } else {
          const zHit: number = cz + ((px - cx) / (ax - cx)) * (az - cz);
          zMin = Math.min(zMin, zHit);
          zMax = Math.max(zMax, zHit);
        }
      }
      if (zMin > zMax) continue;
      // Pad outward to nearest integer lattice bounds so edge rounding never drops a boundary point.
      const zStart: number = Math.max(near, Math.floor(zMin / spacing));
      const zEnd: number = Math.min(far, Math.ceil(zMax / spacing));
      if (zStart > zEnd) continue;
      const ux: number = (ax - px) * scale;
      const vx: number = (bx - px) * scale;
      const wx: number = (cx - px) * scale;
      let row: Map<number, number> | undefined = lower.get(x);
      for (let z: number = zStart; z <= zEnd; ++z) {
        const pz: number = z * spacing;
        // From the point itself, the two directions of an edge give the same number with opposite
        // signs, so of two triangles at an edge one always holds the point.
        const uz: number = (az - pz) * scale;
        const vz: number = (bz - pz) * scale;
        const wz: number = (cz - pz) * scale;
        const u: number = way * (vx * wz - vz * wx);
        if (u < 0) continue;
        const v: number = way * (wx * uz - wz * ux);
        if (v < 0) continue;
        const w: number = way * (ux * vz - uz * vx);
        if (w < 0) continue;
        const whole: number = u + v + w;
        if (whole === 0) continue;
        if (ay === undefined) {
          ay = positions[a + 1]!;
          by = positions[b + 1]!;
          cy = positions[c + 1]!;
        }
        const height: number = ay === by && ay === cy ? ay :
          (u / whole) * ay + (v / whole) * by! + (w / whole) * cy!;
        if (row === undefined) {
          row = new Map();
          lower.set(x, row);
        }
        const before: number | undefined = row.get(z);
        if (before === undefined || height < before) row.set(z, height);
      }
    }
  }
  return lower;
}
