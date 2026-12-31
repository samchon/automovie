import { AutoMovieGeometryUnitStepOperations } from "@automovie/geometry";

/**
 * Prepare the height of the skin wrinkles that a compression drives at a surface point, metres.
 *
 * Skin compressed along `axis` buckles into ridges and valleys running perpendicular to
 * `axis` (Cerda & Mahadevan 2003). Each crease is a narrow valley flanked by
 * softer shoulders. Blend single, staggered creases with smooth finite support. A coherent
 * compression field can then turn a crease without repeating it over the whole cheek.
 *
 * The returned height takes the surface position in rest metres, the unit outward normal, the
 * normalized compressive strain there from zero to one, and the compression's direction at rest,
 * which is projected onto the tangent plane. It is negative in valleys. A cell of the noise is far wider
 * than a texel, so points asked one beside the other share its corners.
 *
 * @reference Lagae et al. 2009, https://graphics.cs.kuleuven.be/publications/LLDD09PNSGC/
 *   for localized directional kernels. Here a single valley replaces the oscillating carrier.
 * @reference Cerda and Mahadevan 2003, "Geometry and Physics of Wrinkling",
 *   Phys. Rev. Lett. 90, 074302.
 * @reference Skin Res Technol, doi:10.1111/srt.13190, PMC9838641: primary lines of young
 *   skin (0.04 mm) vs aged wrinkle folds (up to 1.2 mm).
 *
 * @param wrinkles Authored wrinkle depth share, zero to one.
 * @param seed Unsigned 32-bit person seed.
 * @param origin Rest anchor of the face in metres, at the eyes on its unwrapping cylinder.
 */
export function prepareHumanCompressionWrinkles(
  wrinkles: number,
  seed: number,
  origin: readonly [number, number, number] = [0, 0, 0],
): (
  point: readonly number[],
  normal: readonly number[],
  strain: number,
  axis: readonly number[],
) => number {
  const depth: number = 0.66 * MAX_DEPTH * (YOUNG + (1 - YOUNG) * Math.max(0, Math.min(1, wrinkles)));
  const centers: Float64Array = new Float64Array(3 * 8);
  let left: number = Infinity;
  let bottom: number = Infinity;
  let back: number = Infinity;
  return (point, normal, strain, axis): number => {
    if (strain <= 1e-4) return 0;
    const nx: number = normal[0]!;
    const ny: number = normal[1]!;
    const nz: number = normal[2]!;
    // Project compression direction onto the local tangent plane.
    const dot: number = axis[0]! * nx + axis[1]! * ny + axis[2]! * nz;
    const dx: number = axis[0]! - dot * nx;
    const dy: number = axis[1]! - dot * ny;
    const dz: number = axis[2]! - dot * nz;
    const squared: number = dx * dx + dy * dy + dz * dz;
    if (squared < 1e-12) return 0;

    const x: number = (point[0]! - origin[0]) / SPACING;
    const y: number = (point[1]! - origin[1]) / SPACING;
    const z: number = (point[2]! - origin[2]) / SPACING;
    const ix: number = Math.floor(x);
    const iy: number = Math.floor(y);
    const iz: number = Math.floor(z);
    if (ix !== left || iy !== bottom || iz !== back) {
      left = ix;
      bottom = iy;
      back = iz;
      for (let k: number = 0; k < 8; ++k) {
        const a: number = ix + (k & 1);
        const b: number = iy + ((k >> 1) & 1);
        const c: number = iz + (k >> 2);
        // Three disjoint ten-bit fractions displace the crease by at most
        // half a cell on each axis. Adjacent cells agree at shared corners.
        const bits: number = hashInt(a, b, c, seed);
        centers[3 * k] = a + (bits & 1023) / 1024 - 0.5;
        centers[3 * k + 1] = b + ((bits >>> 10) & 1023) / 1024 - 0.5;
        centers[3 * k + 2] = c + ((bits >>> 20) & 1023) / 1024 - 0.5;
      }
    }
    const fx: number = AutoMovieGeometryUnitStepOperations.smoothstep(x - ix);
    const fy: number = AutoMovieGeometryUnitStepOperations.smoothstep(y - iy);
    const fz: number = AutoMovieGeometryUnitStepOperations.smoothstep(z - iz);
    // The shoulder reaches a quarter of a cell. Square the projection
    // before normalizing so both signs of the principal axis agree.
    const scale: number = 16 / squared;
    let field: number = 0;
    for (let k: number = 0; k < 8; ++k) {
      // Only a local separation rotates with the axis. A point's distance
      // from the floor or from the eyes cannot amplify the change of angle.
      const across: number =
        (x - centers[3 * k]!) * dx +
        (y - centers[3 * k + 1]!) * dy +
        (z - centers[3 * k + 2]!) * dz;
      const u: number = across * across * scale;
      if (u >= 1) continue;
      const taper: number = 1 - u;
      const square: number = taper * taper;
      const fourth: number = square * square;
      const weight: number = (k & 1 ? fx : 1 - fx) *
        (k & 2 ? fy : 1 - fy) * (k & 4 ? fz : 1 - fz);
      field += weight * (11 * u - 1) * fourth * fourth;
    }
    return depth * AutoMovieGeometryUnitStepOperations.smoothstepBetween(0, 1, strain) * field;
  };
}

function hashInt(x: number, y: number, z: number, seed: number): number {
  let h: number = Math.imul(x, 0x27d4eb2d) ^
    Math.imul(y, 0x165667b1) ^
    Math.imul(z, 0x9e3779b9) ^
    seed;
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return h ^ (h >>> 16);
}

/**
 * ESTIMATE: separate the centers by two former 4.8 mm pitches on average.
 * A line tapers to zero within one cell either side of its corner. The
 * gap and length vary with seed and direction, independent of age.
 *
 * Within 2.4 mm across the line, 0.66 (11u - 1)(1 - u)^8 with u the
 * squared fraction of that radius retains the former valley's central
 * depth and places the shoulders' zero crossing at 2.4 / sqrt(11) mm
 * (0.72 mm versus 0.74 mm for the two Gaussians). Its slope vanishes
 * at the edge, so the normal image has no crease at the cutoff.
 */
const SPACING: number = 0.0096;

/** Maximum wrinkle valley depth at full age and full compression, metres. */
const MAX_DEPTH: number = 0.0012;

/** Primary line depth of young skin over full wrinkle depth. */
const YOUNG: number = 0.04 / 1.2;
