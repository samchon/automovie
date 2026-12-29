import { hypotBinary64, writeSineCosine } from "../binary64/binary64Operations";
import type { prepareWaterWaves } from "./prepareWaterWaves";

/**
 * Read a static Eulerian height. The displaced coordinate r satisfies
 * r = x + sum(shift sin(k.r + phase - frequency t)). Newton steps solve
 * for the small offset from x, avoiding cancellation at distant parcels.
 */
export function readWaterWaveHeight(
  modes: readonly prepareWaterWaves.IMode[], displaced: boolean, slope: number, margin: number,
): (x: number, z: number, second: number, base: number) => number {
  const trig = new Float64Array(2);
  const phases = new Float64Array(modes.length);
  let crest = 0;
  let reach = 0;
  let highest = 0;
  for (const m of modes) {
    crest += m.amplitude;
    reach += Math.abs(m.sx) + Math.abs(m.sz);
    highest = Math.max(highest, hypotBinary64(m.kx, m.kz));
  }
  // Same height, phase and position budgets as the fluid frame reader.
  const allowance = 5e-5 * crest;
  const target = Math.min(margin * Math.min(1e-3 * crest, Math.PI / 360 / highest), allowance / slope);
  return (x, z, second, base) => {
    let magnitude = 0;
    for (let i = 0; i < modes.length; ++i) {
      const m = modes[i]!;
      const u = m.kx * x;
      const v = m.kz * z;
      const time = m.omega * second;
      phases[i] = u + v + (m.phase - time);
      magnitude = Math.max(magnitude, Math.abs(u) + Math.abs(v) + Math.abs(time) + Math.abs(m.phase));
    }
    let ox = 0;
    let oz = 0;
    let previous = Infinity;
    let fromX = 0;
    let fromZ = 0;
    // Phase dot products, trig and accumulation have errors proportional
    // to their absolute operands. Bound their effect through the inverse.
    const phaseError = 16 * Number.EPSILON * (1 + magnitude + highest * reach);
    const sumError = (modes.length + 4) * Number.EPSILON;
    const positionError = (phaseError + sumError) * reach;
    const heightError = phaseError * crest + sumError * (Math.abs(base) + crest);
    for (let attempt = 0; attempt < 64; ++attempt) {
      let height = base;
      let dx = 0, dz = 0, xx = 1, xz = 0, zx = 0, zz = 1;
      for (let i = 0; i < modes.length; ++i) {
        const m = modes[i]!;
        writeSineCosine(phases[i]! + m.kx * ox + m.kz * oz, trig, 0);
        const cosine = trig[1]!;
        height += m.amplitude * cosine;
        if (!displaced) continue;
        dx += m.sx * trig[0]!;
        dz += m.sz * trig[0]!;
        xx -= m.sx * m.kx * cosine;
        xz -= m.sx * m.kz * cosine;
        zx -= m.sz * m.kx * cosine;
        zz -= m.sz * m.kz * cosine;
      }
      if (!Number.isFinite(height)) break;
      if (!displaced) return height;
      const rx = ox - dx;
      const rz = oz - dz;
      const error = hypotBinary64(rx, rz);
      if (error <= target && heightError + slope * (error + positionError) <= allowance)
        return height;
      if (error >= previous) {
        const nextX = (fromX + ox) / 2;
        const nextZ = (fromZ + oz) / 2;
        if (nextX === ox && nextZ === oz) break;
        ox = nextX;
        oz = nextZ;
        continue;
      }
      previous = error;
      fromX = ox;
      fromZ = oz;
      const determinant = xx * zz - xz * zx;
      if (!(determinant > 0)) break;
      ox -= (zz * rx - xz * rz) / determinant;
      oz -= (xx * rz - zx * rx) / determinant;
    }
    throw new RangeError("Water height cannot be resolved within the wave field's inverse and height bounds.");
  };
}
