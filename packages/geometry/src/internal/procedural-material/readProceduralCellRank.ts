import { hypotBinary64 } from "../binary64/binary64Operations";
import { powerOfTwo } from "../binary64/binary64Operations/powerOfTwo";
import type { ProceduralSeed } from "./ProceduralSeed";
import { permutePcg3d } from "./permutePcg3d";
import { proceduralKey } from "./proceduralKey";

/** Visit the centre before its six face, twelve edge and eight corner neighbours. */
const NEIGHBOUR_OFFSETS: readonly (readonly [number, number, number])[] = [
  [0, 0, 0],
  [-1, 0, 0], [1, 0, 0], [0, -1, 0], [0, 1, 0], [0, 0, -1], [0, 0, 1],
  [-1, -1, 0], [-1, 1, 0], [1, -1, 0], [1, 1, 0],
  [-1, 0, -1], [-1, 0, 1], [1, 0, -1], [1, 0, 1],
  [0, -1, -1], [0, -1, 1], [0, 1, -1], [0, 1, 1],
  [-1, -1, -1], [-1, -1, 1], [-1, 1, -1], [-1, 1, 1],
  [1, -1, -1], [1, -1, 1], [1, 1, -1], [1, 1, 1],
];

// Include every candidate whose norm may need power-of-two scaling.
const SMALL_NORM_SQUARED: number = 3 * powerOfTwo(-900);

/**
 * Evaluate 3D Worley cellular feature distances `(F1, F2)` using one hashed
 * feature point per unit lattice cell across the 3x3x3 neighbourhood, pruning
 * cells whose box distance exceeds the last required rank. A shared pair
 * requests both ranks even when its first reader asks only for F1.
 *
 * @reference Worley (1996), "A Cellular Texture Basis Function", SIGGRAPH 1996
 */
export function readProceduralCellRank(
  seed: ProceduralSeed,
  layer: number,
  x: number,
  y: number,
  z: number,
  nearest: 1 | 2,
  pair?: [number, number],
): number {
  const i: number = Math.floor(x);
  const j: number = Math.floor(y);
  const k: number = Math.floor(z);
  const words: [number, number, number] =
    typeof seed === "number" ? proceduralKey(seed, layer) : [0, 0, 0];
  const [kx, ky, kz]: readonly [number, number, number] =
    typeof seed === "number" ? words : seed(layer);

  // Rounded neighbours may coincide. Bound the same rounded additions as
  // the feature placement, once for each of the six faces.
  function square(gap: number): number {
    return gap * gap;
  }
  const left: number = square(Math.max(0, x - (i - 1 + 1)));
  const right: number = square(Math.max(0, i + 1 - x));
  const below: number = square(Math.max(0, y - (j - 1 + 1)));
  const above: number = square(Math.max(0, j + 1 - y));
  const back: number = square(Math.max(0, z - (k - 1 + 1)));
  const front: number = square(Math.max(0, k + 1 - z));
  const firstOnly: boolean = nearest === 1 && pair === undefined;
  let f1: number = Infinity;
  let f2: number = Infinity;
  let tiny: number | undefined;
  for (const [di, dj, dk] of NEIGHBOUR_OFFSETS) {
    const lower: number =
      (di < 0 ? left : di > 0 ? right : 0) +
      (dj < 0 ? below : dj > 0 ? above : 0) +
      (dk < 0 ? back : dk > 0 ? front : 0);
    if (lower > (firstOnly ? f1 : f2)) continue;
    const ix: number = i + di;
    const iy: number = j + dj;
    const iz: number = k + dk;
    permutePcg3d(ix ^ kx, iy ^ ky, iz ^ kz, words);
    const dx: number = ix + words[0] / 4294967296 - x;
    const dy: number = iy + words[1] / 4294967296 - y;
    const dz: number = iz + words[2] / 4294967296 - z;
    const d: number = dx * dx + dy * dy + dz * dz;
    if (d >= (firstOnly ? f1 : f2)) continue;
    // Feature coordinates are multiples of 2^-32, so all features this
    // close to the same point coincide, even when a square underflows.
    if (d <= SMALL_NORM_SQUARED) tiny ??= hypotBinary64(dx, dy, dz);
    if (firstOnly) {
      f1 = d;
      if (d === 0) break;
      continue;
    }
    if (d < f1) {
      f2 = f1;
      f1 = d;
    } else f2 = d;
    if (f2 === 0) break;
  }
  if (pair === undefined) {
    const square: number = nearest === 1 ? f1 : f2;
    return square === f1 && tiny !== undefined ? tiny : Math.sqrt(square);
  }
  pair[0] = tiny ?? Math.sqrt(f1);
  pair[1] = f2 === f1 ? pair[0] : Math.sqrt(f2);
  return pair[nearest - 1]!;
}
