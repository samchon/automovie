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
  const levels: ILevel[] = [{ data, size }];
  while (Math.max(...levels[levels.length - 1]!.size) > 1)
    levels.push(halve(levels[levels.length - 1]!));

  return (x: number, y: number, z: number, width: number): number => {
    const margin: number = 0.5 +
      Math.min(x, y, z, size[0] - 1 - x, size[1] - 1 - y, size[2] - 1 - z);
    if (margin <= 0) return 0;
    if (width <= 1) return read(levels[0]!, x, y, z, 1);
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
  readonly size: readonly [number, number, number];
}

/** Mean of every two cells each way. Beyond the grid there is no hair. */
function halve({ data, size: [w, h, l] }: ILevel): ILevel {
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
          if (i < w && j < h && k < l) sum += data[i + w * (j + h * k)]!;
        }
        out[at] = sum / 8;
      }
  return { data: out, size };
}

/** Read between the eight cells around a place of the finest level. */
function read(
  { data, size: [w, h, l] }: ILevel,
  x: number,
  y: number,
  z: number,
  scale: number,
): number {
  const a: number = Math.min(w - 1, Math.max(0, (x + 0.5) / scale - 0.5));
  const b: number = Math.min(h - 1, Math.max(0, (y + 0.5) / scale - 0.5));
  const c: number = Math.min(l - 1, Math.max(0, (z + 0.5) / scale - 0.5));
  const i: number = Math.floor(a);
  const j: number = Math.floor(b);
  const k: number = Math.floor(c);
  let sum: number = 0;
  for (let corner: number = 0; corner < 8; ++corner) {
    const right: number = corner & 1;
    const over: number = corner >> 1 & 1;
    const ahead: number = corner >> 2;
    const share: number = (right ? a - i : 1 - a + i) *
      (over ? b - j : 1 - b + j) *
      (ahead ? c - k : 1 - c + k);
    if (share > 0)
      sum += share * data[i +
      right +
      w * (j +
      over +
      h * (k +
      ahead))]!;
  }
  return sum;
}
