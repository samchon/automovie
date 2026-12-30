import { AutoMovieGeometryMath } from "@automovie/geometry";

/**
 * Read a grid of hair density over a patch as wide as asked.
 *
 * @reference [Humanoit](https://github.com/azakhary/humanoit): the level of detail that a
 *   patch's width picks, the fade over half that width at the border, where empty cells mix
 *   with hair in coarser levels, and the correction for a cone that is open in part. The
 *   levels are those that a graphics driver makes, each cell the mean of eight
 *
 * @param data Density in every cell, across, then up, then along.
 * @param size Cells across, up and along.
 * @returns Reads the density at a place in cells, the first cell's centre at
 *   zero, over a patch of a width in cells.
 */
export function coarsenHumanHairGrid(
  data: Float32Array,
  size: readonly [number, number, number],
): (x: number, y: number, z: number, width: number) => number {
  const [w, h, l] = size;
  const occupied = new Uint8Array(data.length);
  if (data.length === 1 && data[0] !== 0) occupied[0] = 1;
  const levels: ILevel[] = [{ data, size: [w, h, l], occupied }];
  while (Math.max(...levels[levels.length - 1]!.size) > 1)
    levels.push(halve(levels[levels.length - 1]!));

  return (x: number, y: number, z: number, width: number): number => {
    if (width <= 1) {
      if (x <= -0.5 || y <= -0.5 || z <= -0.5 ||
          x >= w - 0.5 || y >= h - 0.5 || z >= l - 0.5) return 0;
      return read(levels[0]!, x, y, z, 1);
    }
    const margin: number = 0.5 +
      Math.min(x, y, z, w - 1 - x, h - 1 - y, l - 1 - z);
    if (margin <= 0) return 0;
    const level: number = Math.min(
      levels.length - 1,
      AutoMovieGeometryMath.log(width) / Math.LN2,
    );
    const low: number = Math.min(levels.length - 2, Math.floor(level));
    const near: number = read(levels[low]!, x, y, z, 1 << low);
    const far: number = read(levels[low + 1]!, x, y, z, 2 << low);
    return (near +
      (level -
      low) * (far -
      near)) * Math.min(1, 2 * margin / width) /
      (1 +
      0.22 * (width -
      1));
  };
}

/** One level of detail. */
interface ILevel {
  readonly data: Float32Array;
  /** Finest interpolation cubes with at least one nonzero corner. */
  readonly occupied?: Uint8Array;
  readonly size: readonly [number, number, number];
}

/** Mean of every two cells each way. Beyond the grid there is no hair. */
function halve({ data, occupied, size: [w, h, l] }: ILevel): ILevel {
  const size: [number, number, number] = [
    Math.ceil(w / 2),
    Math.ceil(h / 2),
    Math.ceil(l / 2),
  ];
  const out: Float32Array = new Float32Array(size[0] * size[1] * size[2]);
  for (let z: number = 0, at: number = 0; z < size[2]; ++z)
    for (let y: number = 0; y < size[1]; ++y)
      for (let x: number = 0; x < size[0]; ++x, ++at) {
        let sum: number = 0;
        for (let corner: number = 0; corner < 8; ++corner) {
          const i: number = 2 * x + (corner & 1);
          const j: number = 2 * y + (corner >> 1 & 1);
          const k: number = 2 * z + (corner >> 2);
          if (i >= w || j >= h || k >= l) continue;
          const index: number = i + w * (j + h * k);
          const value: number = data[index]!;
          sum += value;
          if (value !== 0 && occupied !== undefined) {
            // A cell contributes to cubes beginning here or one place
            // earlier on each axis. Mark them in this same traversal.
            const plane: number = w * h;
            occupied[index] = 1;
            if (i > 0) occupied[index - 1] = 1;
            if (j > 0) {
              occupied[index - w] = 1;
              if (i > 0) occupied[index - w - 1] = 1;
            }
            if (k > 0) {
              occupied[index - plane] = 1;
              if (i > 0) occupied[index - plane - 1] = 1;
              if (j > 0) {
                occupied[index - plane - w] = 1;
                if (i > 0) occupied[index - plane - w - 1] = 1;
              }
            }
          }
        }
        out[at] = sum / 8;
      }
  return { data: out, size };
}

/** Read between the eight cells around a place of the finest level. */
function read(
  level: ILevel,
  x: number,
  y: number,
  z: number,
  scale: number,
): number {
  const data: Float32Array = level.data;
  const w: number = level.size[0];
  const h: number = level.size[1];
  const l: number = level.size[2];
  const a: number = Math.min(w - 1, Math.max(0, (x + 0.5) / scale - 0.5));
  const b: number = Math.min(h - 1, Math.max(0, (y + 0.5) / scale - 0.5));
  const c: number = Math.min(l - 1, Math.max(0, (z + 0.5) / scale - 0.5));
  const i: number = Math.floor(a);
  const j: number = Math.floor(b);
  const k: number = Math.floor(c);
  const start: number = i + w * (j + h * k);
  if (level.occupied?.[start] === 0) return 0;
  // Both planes use the same four weights. Keep the corner order and
  // multiply each weight by the depth share before reading the density.
  const left: number = 1 - a + i;
  const right: number = a - i;
  const bottom: number = 1 - b + j;
  const top: number = b - j;
  const near: number = 1 - c + k;
  const far: number = c - k;
  const lb: number = left * bottom;
  const rb: number = right * bottom;
  const lt: number = left * top;
  const rt: number = right * top;
  let sum: number = 0;
  sum += lb * near * data[start]!;
  if (rb > 0) sum += rb * near * data[start + 1]!;
  if (lt > 0) sum += lt * near * data[start + w]!;
  if (rt > 0) sum += rt * near * data[start + w + 1]!;
  if (far > 0) {
    const next: number = start + w * h;
    sum += lb * far * data[next]!;
    if (rb > 0) sum += rb * far * data[next + 1]!;
    if (lt > 0) sum += lt * far * data[next + w]!;
    if (rt > 0) sum += rt * far * data[next + w + 1]!;
  }
  return sum;
}
