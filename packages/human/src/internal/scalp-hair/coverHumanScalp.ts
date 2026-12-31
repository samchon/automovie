import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanHairStrands } from "./IHumanHairStrands";
import { prepareHumanScalpFootprint } from "./prepareHumanScalpFootprint";

/**
 * Read how much of the scalp the lowest stretch of its hair covers.
 *
 * Every hair gives the area of its first centimetre to the skin under it. Short hair
 * is seen through to the skin, and so is a place that long hair leaves, such as
 * the end of a part. Skin there takes the colour of the hair by the share that its
 * own hair hides, for the hair at the root is finer and denser than what is drawn.
 * Hair that lies at random over an area of its own leaves a share of 1 / e bare.
 *
 * A part and a hairline keep their skin, because hair leaves both and gives its area
 * to the skin beside them. Under hair coverage, the scalp is tinted toward the hair
 * colour in proportion to coverage.
 *
 * @param strands Hair of the cut. Short hairs of one row are joined by links
 *   without width.
 * @param centre Middle of the head, figure metres.
 * @returns Share of the skin that is covered at a place, from zero to one.
 */
export function coverHumanScalp(
  strands: Pick<IHumanHairStrands, "count" | "points" | "positions" | "radii">,
  centre: AutoMovieVector3Tuple,
): ((place: AutoMovieVector3Tuple) => number) & {
  /** World-space AABB `[minX, minY, minZ, maxX, maxY, maxZ]` outside which coverage is 0. */
  readonly bounds: readonly [number, number, number, number, number, number];
} {
  const { count, points, positions, radii }: typeof strands = strands;
  /** Place and area of what lies over each cell, four numbers each, keyed by packed integer cell coordinates. */
  const cells: Map<number, number[]> = new Map();
  const place: AutoMovieVector3Tuple = [0, 0, 0];
  let minX: number = Infinity;
  let minY: number = Infinity;
  let minZ: number = Infinity;
  let maxX: number = -Infinity;
  let maxY: number = -Infinity;
  let maxZ: number = -Infinity;
  for (let hair: number = 0; hair < count; ++hair) {
    let arc: number = 0;
    let far: number = 0;
    for (let k: number = 1; k < points; ++k) {
      const to: number = points * hair + k;
      const from: number = to - 1;
      if (radii[from] === 0 && radii[to] === 0) {
        arc = 0;
        continue;
      }
      if (arc >= REACH) continue;
      const x: number = positions[3 * from]!;
      const y: number = positions[3 * from + 1]!;
      const z: number = positions[3 * from + 2]!;
      const dx: number = positions[3 * to]! - x;
      const dy: number = positions[3 * to + 1]! - y;
      const dz: number = positions[3 * to + 2]! - z;
      const length: number = AutoMovieGeometryMath.hypot(dx, dy, dz);
      if (length === 0) continue;
      if (arc === 0)
        far = AutoMovieGeometryMath.hypot(x - centre[0], y - centre[1], z - centre[2]);
      const taken: number = Math.min(length, REACH - arc);
      arc += taken;
      // Pieces shorter than the way over which each is spread, or the hair would begin
      // half a step away from its root and leave a bare strip where it parts.
      const parts: number = Math.ceil(2 * taken / NEAR);
      const end: number = taken === length
        ? radii[to]!
        : radii[from]! + (radii[to]! - radii[from]!) * (taken / length);
      const area: number = taken * (radii[from]! + end) / parts;
      for (let part: number = 0; part < parts; ++part) {
        const share: number = (part + 0.5) / parts * taken / length;
        place[0] = x + share * dx - centre[0];
        place[1] = y + share * dy - centre[1];
        place[2] = z + share * dz - centre[2];
        // Straight under the hair, as far out as its root.
        const down: number = far / (AutoMovieGeometryMath.hypot(...place) || 1);
        for (let axis: number = 0; axis < 3; ++axis)
          place[axis] = centre[axis]! + down * place[axis]!;
        if (place[0] < minX) minX = place[0];
        if (place[1] < minY) minY = place[1];
        if (place[2] < minZ) minZ = place[2];
        if (place[0] > maxX) maxX = place[0];
        if (place[1] > maxY) maxY = place[1];
        if (place[2] > maxZ) maxZ = place[2];
        const key: number = packCell(bin(place[0]), bin(place[1]), bin(place[2]));
        const cell: number[] | undefined = cells.get(key);
        if (cell === undefined) cells.set(key, [place[0], place[1], place[2], area]);
        else cell.push(place[0], place[1], place[2], area);
      }
    }
  }

  const bounds: readonly [number, number, number, number, number, number] = minX === Infinity
    ? [0, 0, 0, -1, -1, -1]
    : [minX - NEAR, minY - NEAR, minZ - NEAR, maxX + NEAR, maxY + NEAR, maxZ + NEAR];

  // A scalp fits in a small box of cells. Give each occupied cell its
  // direct address and leave room for queries one bin outside either edge
  // and their neighbours. Keep sparse storage for unusually large extents.
  const x0: number = bin(bounds[0]) - 1;
  const y0: number = bin(bounds[1]) - 1;
  const z0: number = bin(bounds[2]) - 1;
  const width: number = bin(bounds[3]) + 2 - x0;
  const plane: number = width * (bin(bounds[4]) + 2 - y0);
  const volume: number = plane * (bin(bounds[5]) + 2 - z0);
  const grid: (number[] | undefined)[] | undefined =
    cells.size > 0 && volume <= Math.min(1 << 20, 128 * cells.size)
      ? new Array<number[] | undefined>(volume)
      : undefined;
  // One bit for each of the 27 cells visited by a query. Ascending bits
  // preserve z, y, x order, including ties on a bin boundary.
  const occupied = grid === undefined ? undefined : new Uint32Array(volume);
  // The table tests 27 neighbours for 512 subcells. Only build it for
  // dense scalp fields with at least that many occupied cells.
  const footprint = grid !== undefined && cells.size >= 512
    ? prepareHumanScalpFootprint()
    : undefined;
  const offsets = new Int32Array(27);
  if (grid !== undefined && occupied !== undefined) {
    for (let n: number = 0; n < 27; ++n)
      offsets[n] = n % 3 - 1 + width * (Math.floor(n / 3) % 3 - 1) +
        plane * (Math.floor(n / 9) - 1);
    for (const cell of cells.values()) {
      const i: number = bin(cell[0]!) - x0;
      const j: number = bin(cell[1]!) - y0;
      const k: number = bin(cell[2]!) - z0;
      const at: number = i + width * j + plane * k;
      grid[at] = cell;
      for (let n: number = 0; n < 27; ++n)
        occupied[at - offsets[n]!]! |= 1 << n;
    }
    cells.clear();
  }
  return Object.assign(
    ([x, y, z]: AutoMovieVector3Tuple): number => {
      if (
        x < bounds[0] || x > bounds[3] ||
        y < bounds[1] || y > bounds[4] ||
        z < bounds[2] || z > bounds[5]
      )
        return 0;
      const a: number = x / NEAR;
      const b: number = y / NEAR;
      const c: number = z / NEAR;
      const ci: number = Math.floor(a);
      const cj: number = Math.floor(b);
      const ck: number = Math.floor(c);
      const middle: number = ci - x0 + width * (cj - y0) + plane * (ck - z0);
      let sum: number = 0;
      let bits: number = occupied === undefined ? (1 << 27) - 1 : occupied[middle]!;
      if (bits === 0) return 0;
      if (footprint !== undefined) bits &= footprint(a - ci, b - cj, c - ck);
      while (bits !== 0) {
        const n: number = 31 - Math.clz32(bits & -bits);
        bits &= bits - 1;
        const cell: number[] | undefined = grid === undefined
          ? cells.get(packCell(ci + n % 3 - 1, cj + Math.floor(n / 3) % 3 - 1, ck + Math.floor(n / 9) - 1))
          : grid[middle + offsets[n]!];
        if (cell === undefined) continue;
        for (let at: number = 0; at < cell.length; at += 4) {
          const dx: number = cell[at]! - x;
          const dy: number = cell[at + 1]! - y;
          const dz: number = cell[at + 2]! - z;
          const left: number = 1 - (dx * dx + dy * dy + dz * dz) / (NEAR * NEAR);
          if (left > 0) sum += cell[at + 3]! * left * left;
        }
      }
      if (sum === 0) return 0;
      return 1 - AutoMovieGeometryMath.exp(-3 * sum / (Math.PI * NEAR * NEAR));
    },
    { bounds },
  );
}

function bin(value: number): number {
  return Math.floor(value / NEAR);
}

/** Pack signed cell indices (covering +-5 m at 5 mm bins) into one exact IEEE-754 integer key. */
function packCell(i: number, j: number, k: number): number {
  return ((i + CELL_BIAS) * CELL_STRIDE + (j + CELL_BIAS)) * CELL_STRIDE + (k + CELL_BIAS);
}

const CELL_BIAS: number = 16384;
const CELL_STRIDE: number = 32768;

/** ESTIMATE: stretch of a hair that is seen together with its root, metres. */
const REACH: number = 0.01;

/** Distance over which the area of a hair is spread, a cell of the grid that holds its light, metres. */
const NEAR: number = 0.005;
