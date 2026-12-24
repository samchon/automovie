import type {
  IAutoMovieCompileSweepGuideOutput,
} from "../../geometry/sweep/IAutoMovieCompileSweepGuideOutput";
import { evaluateMonotoneCubic } from "../monotone-cubic/evaluateMonotoneCubic";
import { writeMonotoneSlopes } from "../monotone-cubic/writeMonotoneSlopes";
import { SWEEP_GUIDE_DIRECTIONS } from "./SWEEP_GUIDE_DIRECTIONS";

/**
 * Correct a row of section radii by the guides.
 *
 * The correction is the Gordon surface's guide term less its tensor term: at
 * each guide direction, the guide's radius less the row's own radius at `u`,
 * interpolated round the turn by the periodic shape-preserving cubic over guide directions.
 */
export function prepareGuideCorrection(
  guides: IAutoMovieCompileSweepGuideOutput[],
): (base: Float64Array, u: number) => Float64Array {
  const n: number = SWEEP_GUIDE_DIRECTIONS;
  const angles: Float64Array = Float64Array.from(
    guides,
    (g: IAutoMovieCompileSweepGuideOutput): number => g.angle,
  );
  const samples: [number, number, number][] = guides.map(
    ({
      angle,
    }: IAutoMovieCompileSweepGuideOutput): [number, number, number] => {
      const x: number = (angle / (2 * Math.PI)) * n;
      const d: number = Math.floor(x) % n;
      return [d, (d + 1) % n, x - Math.floor(x)];
    },
  );
  return (base: Float64Array, u: number): Float64Array => {
    const values: Float64Array = Float64Array.from(
      guides,
      (g: IAutoMovieCompileSweepGuideOutput, index: number): number => {
        const [left, right, t]: [number, number, number] = samples[index]!;
        const radius: number = g.radius(u);
        const own: number = base[left]! * (1 - t) + base[right]! * t;
        return radius - own;
      },
    );
    const { length: count }: Float64Array = angles;
    const slopes: Float64Array = new Float64Array(count);
    writeMonotoneSlopes(angles, values, count, 2 * Math.PI, slopes);
    const out: Float64Array = new Float64Array(n);
    for (let d: number = 0; d < n; ++d) {
      out[d] = base[d]! + evaluateMonotoneCubic(
        angles, values, slopes, count, 2 * Math.PI, (2 * Math.PI * d) / n,
      );
      if (out[d]! <= 0)
        throw new Error(
          `sweep guides make the section's radius vanish at u = ${u}`,
        );
    }
    return out;
  };
}
