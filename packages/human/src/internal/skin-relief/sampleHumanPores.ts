import { smoothHumanRelief } from "./smoothHumanRelief";

/**
 * Height of the facial pores at one rest point, millimetres, zero between them
 * and negative inside one.
 *
 * Port of the pore term of `MicroDetail` with `Noise.Worley` and `Hash` from
 * UMA's `AAAOrganicGeneratorEngine`
 * (`OverlayPainter/Plugins/AAAOrganicGeneratorPlugins.cs`). See
 * `layHumanWrinkleCurves.ts` for the revision and licence text. The surface
 * cuts a lattice with one jittered sphere per cell, so the pattern has no seam
 * and stays on the skin. Only the cells a pore sphere can reach are searched.
 * A farther point draws no pore upstream either, so no value changes.
 *
 * Size, spacing and depth are measured on facial skin (J Cosmet Dermatol,
 * doi:10.1111/jocd.16795, PMC11755000): 10.99 pores per square centimetre of
 * mean area 0.1186 mm2 and greatest depth 0.0249 mm. A plane cuts spheres of
 * radius `r` and number density `n` with area density `2 n r` and mean section
 * area `2 pi r^2 / 3`, which gives the two constants. Nothing measured was
 * found off the face, so callers draw pores on the face alone.
 *
 * @param x Forward rest place, metres.
 * @param y Upward rest place, metres.
 * @param z Rightward rest place, metres.
 * @param seed Unsigned 32-bit seed.
 */
export function sampleHumanPores(
  x: number,
  y: number,
  z: number,
  seed: number,
): number {
  const px: number = x * CELLS_PER_METRE;
  const py: number = y * CELLS_PER_METRE;
  const pz: number = z * CELLS_PER_METRE;
  const x1: number = Math.floor(px + RADIUS);
  const y1: number = Math.floor(py + RADIUS);
  const z1: number = Math.floor(pz + RADIUS);
  let best: number = RADIUS * RADIUS;
  let depth: number = 0;
  for (let cz: number = Math.floor(pz - RADIUS); cz <= z1; ++cz)
    for (let cy: number = Math.floor(py - RADIUS); cy <= y1; ++cy)
      for (let cx: number = Math.floor(px - RADIUS); cx <= x1; ++cx) {
        const dx: number = cx + hash(cx, cy, cz, seed) - px;
        const dx2: number = dx * dx;
        if (dx2 >= best) continue;
        const dy: number = cy + hash(cx, cy, cz, seed + 17) - py;
        const dxy2: number = dx2 + dy * dy;
        if (dxy2 >= best) continue;
        const dz: number = cz + hash(cx, cy, cz, seed + 31) - pz;
        const squared: number = dxy2 + dz * dz;
        if (squared >= best) continue;
        best = squared;
        depth = smoothHumanRelief(0, 1, hash(cx, cy, cz, seed + 67));
      }
  return depth === 0
    ? 0
    : -DEPTH * depth * (1 - smoothHumanRelief(FLOOR, RADIUS, Math.sqrt(best)));
}

/** Pore sphere radius `sqrt(3 A / (2 pi))` for the mean section area, millimetres. */
const PORE_RADIUS: number = Math.sqrt((3 * 0.1186) / (2 * Math.PI));

/** Lattice cells per metre, from `N / (2 r)` pore spheres per cubic millimetre. */
const CELLS_PER_METRE: number = 1000 * Math.cbrt(0.1099 / (2 * PORE_RADIUS));

/** Pore radius in lattice cells. */
const RADIUS: number = (PORE_RADIUS * CELLS_PER_METRE) / 1000;

/** UMA's radius of the flat pore floor, lattice cells. */
const FLOOR: number = 0.02;

/** Greatest measured pore depth, millimetres. */
const DEPTH: number = 0.0249;

function hash(x: number, y: number, z: number, seed: number): number {
  let h: number = (Math.imul(x, 374761393) + Math.imul(y, 668265263) +
    Math.imul(z, 1442695041) + Math.imul(seed, 69069)) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
  return ((h ^ (h >>> 16)) & 0xffffff) / 16777215;
}
