import {
  AutoMovieGeometryMath,
  AutoMovieGeometryUnitStepOperations as U,
} from "@automovie/geometry";

import { fadeHumanRelief } from "./fadeHumanRelief";

/**
 * Prepare the height of the skin wrinkles that a compression drives at a surface point, metres.
 *
 * Skin compressed along `axis` buckles into ridges and valleys running perpendicular to
 * `axis` (Cerda & Mahadevan 2003). Each crease is a narrow Gaussian valley flanked by
 * softer shoulders, domain-warped and modulated along the ridge direction so lines curve
 * and taper organically without fixed anatomical zones.
 *
 * The returned height takes the surface position in rest metres, the unit outward normal, the
 * normalized compressive strain there from zero to one, and the compression's direction at rest,
 * which is projected onto the tangent plane. It is negative in valleys. A cell of the noise is far wider
 * than a texel, so points asked one beside the other share its corners.
 *
 * @reference Cerda and Mahadevan 2003, "Geometry and Physics of Wrinkling",
 *   Phys. Rev. Lett. 90, 074302.
 * @reference Skin Res Technol, doi:10.1111/srt.13190, PMC9838641: primary lines of young
 *   skin (0.04 mm) vs aged wrinkle folds (up to 1.2 mm).
 *
 * @param wrinkles Authored wrinkle depth share, zero to one.
 * @param seed Unsigned 32-bit person seed.
 */
export function prepareHumanCompressionWrinkles(
  wrinkles: number,
  seed: number,
): (
  point: readonly number[],
  normal: readonly number[],
  strain: number,
  axis: readonly number[],
) => number {
  const depth: number = MAX_DEPTH *
    (YOUNG +
    (1 -
    YOUNG) * Math.max(0, Math.min(1, wrinkles)));
  const sx: number = hashScalar(seed) * WAVELENGTH;
  const sy: number = hashScalar(seed ^ 0x1b873593) * WAVELENGTH;
  const sz: number = hashScalar(seed ^ 0x85ebca6b) * WAVELENGTH;
  const [warpX, warpY, warpZ] = [0, 1, 2].map((): INoise =>
    prepareNoise(seed ^ 0x2c1b3c6d),
  ) as [INoise, INoise, INoise];
  const fade: INoise = prepareNoise(seed ^ 0x51a7d3e9);
  return (point, normal, strain, axis): number => {
    if (strain <= 1e-4) return 0;
    const nx: number = normal[0]!;
    const ny: number = normal[1]!;
    const nz: number = normal[2]!;
    // Project compression direction onto the local tangent plane.
    const dot: number = axis[0]! * nx + axis[1]! * ny + axis[2]! * nz;
    let dx: number = axis[0]! - dot * nx;
    let dy: number = axis[1]! - dot * ny;
    let dz: number = axis[2]! - dot * nz;
    const dNorm: number = AutoMovieGeometryMath.hypot(dx, dy, dz);
    if (dNorm < 1e-6) return 0;
    dx /= dNorm;
    dy /= dNorm;
    dz /= dNorm;

    const px: number = point[0]!;
    const py: number = point[1]!;
    const pz: number = point[2]!;

    // Apply 3D position-space seed offsets and organic spatial warp before projecting onto `d`
    // so flipping the undirected principal axis (`axis -> -axis`) negates `u` cleanly and keeps
    // the even crease profile bit-for-bit sign-invariant across shared mesh edges.
    const wx: number = WARP * (warpX(px * 65, py * 65, pz * 65) - 0.5);
    const wy: number = WARP * (warpY(px * 65 + 11.3, py * 65, pz * 65) - 0.5);
    const wz: number = WARP * (warpZ(px * 65, py * 65 + 17.7, pz * 65) - 0.5);
    const u1: number = (px +
      sx +
      wx) * dx +
      (py +
      sy +
      wy) * dy +
      (pz +
      sz +
      wz) * dz;
    const u2: number = (px + 0.5 * sx -
      0.6 * wx) * dx +
      (py + 0.5 * sy -
      0.6 * wy) * dy +
      (pz + 0.5 * sz -
      0.6 * wz) * dz;
    const alongFade: number = 0.55 + 0.45 * fade(px * 45, py * 45, pz * 45);

    // Primary buckle creases at WAVELENGTH spacing plus finer secondary folds at half wavelength.
    const primary: number = creaseProfile(u1, WAVELENGTH, VALLEY_WIDTH);
    const secondary: number = 0.28 * creaseProfile(
      u2,
      0.55 * WAVELENGTH,
      0.6 * VALLEY_WIDTH,
    );
    const envelope: number = U.smoothstepBetween(0, 1, strain) * alongFade;
    return depth * envelope * (primary + secondary);
  };
}

/** Narrow Gaussian valley between softer raised shoulders, strictly even in `coord`. */
function creaseProfile(
  coord: number,
  wavelength: number,
  width: number,
): number {
  const phase: number = Math.abs(coord) / wavelength;
  const dist: number = (phase - Math.round(phase)) * wavelength;
  const u: number = dist / width;
  const us: number = dist / (SHOULDER_SCALE * width);
  return SHOULDER_ROLL * fadeHumanRelief(us * us) - fadeHumanRelief(u * u);
}

type INoise = (x: number, y: number, z: number) => number;

/** Deterministic 3D value noise in [0, 1], which keeps the corners of the cell that it read last. */
function prepareNoise(seed: number): INoise {
  const corners: Float64Array = new Float64Array(8);
  const cell: [number, number, number] = [Infinity, Infinity, Infinity];
  return (x: number, y: number, z: number): number => {
    const ix: number = Math.floor(x);
    const iy: number = Math.floor(y);
    const iz: number = Math.floor(z);
    if (ix !== cell[0] || iy !== cell[1] || iz !== cell[2]) {
      [cell[0], cell[1], cell[2]] = [ix, iy, iz];
      for (let k: number = 0; k < 8; ++k)
        corners[k] =
          hashInt(ix + (k & 1), iy + ((k >> 1) & 1), iz + (k >> 2), seed);
    }
    const fx: number = U.smoothstep(x - ix);
    const fy: number = U.smoothstep(y - iy);
    const fz: number = U.smoothstep(z - iz);
    const x00: number = corners[0]! + (corners[1]! - corners[0]!) * fx;
    const x10: number = corners[2]! + (corners[3]! - corners[2]!) * fx;
    const x01: number = corners[4]! + (corners[5]! - corners[4]!) * fx;
    const x11: number = corners[6]! + (corners[7]! - corners[6]!) * fx;
    return (x00 + (x10 - x00) * fy) * (1 - fz) + (x01 + (x11 - x01) * fy) * fz;
  };
}

function hashInt(x: number, y: number, z: number, seed: number): number {
  let h: number = Math.imul(x, 0x27d4eb2d) ^
    Math.imul(y, 0x165667b1) ^
    Math.imul(z, 0x9e3779b9) ^
    seed;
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
