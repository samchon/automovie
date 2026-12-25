import { AutoMovieGeometryUnitStepOperations as U } from "@automovie/geometry";

/**
 * Evaluate compression-driven skin wrinkle height at a surface point, metres.
 *
 * Skin compressed along `axis` buckles into ridges and valleys running perpendicular to
 * `axis` (Cerda & Mahadevan 2003). Each crease is a narrow Gaussian valley flanked by
 * softer shoulders, domain-warped and modulated along the ridge direction so lines curve
 * and taper organically without fixed anatomical zones.
 *
 * @reference Cerda and Mahadevan 2003, "Geometry and Physics of Wrinkling",
 *   Phys. Rev. Lett. 90, 074302.
 * @reference Skin Res Technol, doi:10.1111/srt.13190, PMC9838641: primary lines of young
 *   skin (0.04 mm) vs aged wrinkle folds (up to 1.2 mm).
 *
 * @param point Surface position in rest metres.
 * @param normal Unit outward surface normal.
 * @param strain Normalized compressive strain at this point, zero to one.
 * @param axis Compression direction in rest 3D space (projected tangent to `normal`).
 * @param wrinkles Authored wrinkle depth share, zero to one.
 * @param seed Unsigned 32-bit person seed.
 * @returns Surface height offset in metres, negative in valleys.
 */
export function evaluateHumanCompressionWrinkles(
  point: readonly number[],
  normal: readonly number[],
  strain: number,
  axis: readonly number[],
  wrinkles: number,
  seed: number,
): number {
  if (strain <= 1e-4) return 0;
  const nx: number = normal[0]!;
  const ny: number = normal[1]!;
  const nz: number = normal[2]!;
  // Project compression direction onto the local tangent plane.
  const dot: number = axis[0]! * nx + axis[1]! * ny + axis[2]! * nz;
  let dx: number = axis[0]! - dot * nx;
  let dy: number = axis[1]! - dot * ny;
  let dz: number = axis[2]! - dot * nz;
  const dNorm: number = Math.hypot(dx, dy, dz);
  if (dNorm < 1e-6) return 0;
  dx /= dNorm;
  dy /= dNorm;
  dz /= dNorm;

  // Tangent running along the crease ridge (perpendicular to compression and normal).
  const tx: number = ny * dz - nz * dy;
  const ty: number = nz * dx - nx * dz;
  const tz: number = nx * dy - ny * dx;

  const px: number = point[0]!;
  const py: number = point[1]!;
  const pz: number = point[2]!;
  const u: number = px * dx + py * dy + pz * dz;
  const v: number = px * tx + py * ty + pz * tz;

  // Gentle organic wander along the crease and natural breaks along its length.
  const shift: number = hashScalar(seed) * WAVELENGTH;
  const warp: number = WARP * (valueNoise3(px * 65, py * 65, pz * 65, seed ^ 0x2c1b3c6d) - 0.5);
  const alongFade: number = 0.55 + 0.45 * valueNoise2(u * 120, v * 35, seed ^ 0x51a7d3e9);

  // Primary buckle creases at WAVELENGTH spacing plus finer secondary folds at half wavelength.
  const primary: number = creaseProfile(u + shift + warp, WAVELENGTH, VALLEY_WIDTH);
  const secondary: number = 0.28 * creaseProfile(
    u + 0.5 * shift - 0.6 * warp,
    0.55 * WAVELENGTH,
    0.6 * VALLEY_WIDTH,
  );
  const depth: number = MAX_DEPTH * (YOUNG + (1 - YOUNG) * Math.max(0, Math.min(1, wrinkles)));
  const envelope: number = U.smoothstepBetween(0, 1, strain) * alongFade;
  return depth * envelope * (primary + secondary);
}

/** Narrow Gaussian valley between softer raised shoulders. */
function creaseProfile(coord: number, wavelength: number, width: number): number {
  const phase: number = coord / wavelength;
  const dist: number = (phase - Math.round(phase)) * wavelength;
  const u: number = dist / width;
  const us: number = dist / (SHOULDER_SCALE * width);
  return SHOULDER_ROLL * Math.exp(-us * us) - Math.exp(-u * u);
}

/** Deterministic 2D value noise in [0, 1]. */
function valueNoise2(x: number, y: number, seed: number): number {
  const ix: number = Math.floor(x);
  const iy: number = Math.floor(y);
  const fx: number = U.smoothstep(x - ix);
  const fy: number = U.smoothstep(y - iy);
  const a: number = hashInt(ix, iy, 0, seed);
  const b: number = hashInt(ix + 1, iy, 0, seed);
  const c: number = hashInt(ix, iy + 1, 0, seed);
  const d: number = hashInt(ix + 1, iy + 1, 0, seed);
  return (a + (b - a) * fx) * (1 - fy) + (c + (d - c) * fx) * fy;
}

/** Deterministic 3D value noise in [0, 1]. */
function valueNoise3(x: number, y: number, z: number, seed: number): number {
  const ix: number = Math.floor(x);
  const iy: number = Math.floor(y);
  const iz: number = Math.floor(z);
  const fx: number = U.smoothstep(x - ix);
  const fy: number = U.smoothstep(y - iy);
  const fz: number = U.smoothstep(z - iz);
  const c000: number = hashInt(ix, iy, iz, seed);
  const c100: number = hashInt(ix + 1, iy, iz, seed);
  const c010: number = hashInt(ix, iy + 1, iz, seed);
  const c110: number = hashInt(ix + 1, iy + 1, iz, seed);
  const c001: number = hashInt(ix, iy, iz + 1, seed);
  const c101: number = hashInt(ix + 1, iy, iz + 1, seed);
  const c011: number = hashInt(ix, iy + 1, iz + 1, seed);
  const c111: number = hashInt(ix + 1, iy + 1, iz + 1, seed);
  const x00: number = c000 + (c100 - c000) * fx;
  const x10: number = c010 + (c110 - c010) * fx;
  const x01: number = c001 + (c101 - c001) * fx;
  const x11: number = c011 + (c111 - c011) * fx;
  return (x00 + (x10 - x00) * fy) * (1 - fz) + (x01 + (x11 - x01) * fy) * fz;
}

function hashInt(x: number, y: number, z: number, seed: number): number {
  let h: number = Math.imul(x, 0x27d4eb2d) ^ Math.imul(y, 0x165667b1) ^ Math.imul(z, 0x9e3779b9) ^ seed;
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function hashScalar(seed: number): number {
  return hashInt(17, 31, 53, seed);
}

/** Primary facial skin buckling wavelength, metres (Cerda & Mahadevan / Kuwazuru et al.). */
const WAVELENGTH: number = 0.0048;

/** Half-width of the narrow valley of one crease, metres. */
const VALLEY_WIDTH: number = 0.00065;

/** Shoulder breadth over valley breadth and shoulder height share. */
const SHOULDER_SCALE: number = 2.4;
const SHOULDER_ROLL: number = 0.34;

/** Maximum lateral wander of a crease, metres. */
const WARP: number = 0.0012;

/** Maximum wrinkle valley depth at full age and full compression, metres. */
const MAX_DEPTH: number = 0.0012;

/** Primary line depth of young skin over full wrinkle depth. */
const YOUNG: number = 0.04 / 1.2;
