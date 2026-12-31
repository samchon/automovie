import { AutoMovieGeometryUnitStepOperations } from "@automovie/geometry";

/**
 * Interpolate periodic grain in scan order. Consume each line before the next.
 *
 * Keep horizontal interpolation first in both directions. A column needs one
 * horizontal blend per lattice row. Adjacent rows share their two boundaries
 * until the scan crosses the next cell. Keep both at binary64 precision.
 */
export function scanGrainNoise(
  cells: number,
  size: number,
): (points: ArrayLike<number>, transpose?: boolean) => (line: number) => Float64Array {
  const near: Uint32Array = new Uint32Array(size);
  const far: Uint32Array = new Uint32Array(size);
  const share: Float64Array = new Float64Array(size);
  for (let x: number = 0; x < size; ++x) {
    const u: number = (x * cells) / size;
    near[x] = Math.floor(u);
    far[x] = (near[x]! + 1) % cells;
    share[x] = AutoMovieGeometryUnitStepOperations.smoothstep(u - near[x]!);
  }
  return (points: ArrayLike<number>, transpose: boolean = false) => {
    const out: Float64Array = new Float64Array(size);
    if (transpose) {
      const column: Float64Array = new Float64Array(cells);
      return (x: number): Float64Array => {
        const i: number = near[x]!;
        const k: number = far[x]!;
        const a: number = share[x]!;
        for (let j: number = 0; j < cells; ++j) {
          const base: number = j * cells;
          column[j] = mix(points[base + i]!, points[base + k]!, a);
        }
        for (let y: number = 0; y < size; ++y)
          out[y] = mix(column[near[y]!]!, column[far[y]!]!, share[y]!);
        return out;
      };
    }
    function expand(row: number, target: Float64Array): void {
      const base: number = row * cells;
      for (let x: number = 0; x < size; ++x)
        target[x] = mix(points[base + near[x]!]!, points[base + far[x]!]!, share[x]!);
    }
    let low: Float64Array = new Float64Array(size);
    let high: Float64Array = new Float64Array(size);
    let first: number = -1;
    let second: number = -1;
    return (y: number): Float64Array => {
      if (near[y] !== first) {
        first = near[y]!;
        if (first === second) {
          const swap: Float64Array = low;
          low = high;
          high = swap;
        } else expand(first, low);
        second = far[y]!;
        expand(second, high);
      }
      const b: number = share[y]!;
      for (let x: number = 0; x < size; ++x)
        out[x] = mix(low[x]!, high[x]!, b);
      return out;
    };
  };
}

function mix(a: number, b: number, t: number): number {
  return a + t * (b - a);
}
