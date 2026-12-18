import { HUMAN_SEQUENTIAL_CONVEX_EPSILON } from "./HUMAN_SEQUENTIAL_CONVEX_EPSILON";
import type { IHumanSequentialConvexRow } from "./IHumanSequentialConvexRow";

/**
 * Linearise a vector function by forward differences (`calcForwardNumJac`,
 * tesseract-robotics/trajopt 23335de0, `trajopt_sco/src/num_diff.cpp`).
 *
 * @param g The function.
 * @param variables The variables it reads.
 * @returns The reader of one row per value, about a point.
 */
export function prepareHumanForwardRows(
  g: (x: readonly number[]) => readonly number[],
  variables: readonly number[],
): (x: readonly number[]) => readonly IHumanSequentialConvexRow[] {
  return (x: readonly number[]): readonly IHumanSequentialConvexRow[] => {
    const value: readonly number[] = g(x);
    const slopes: number[][] = value.map((): number[] => []);
    const moved: number[] = [...x];
    for (const i of variables) {
      moved[i] = x[i]! + HUMAN_SEQUENTIAL_CONVEX_EPSILON;
      const after: readonly number[] = g(moved);
      slopes.forEach((slope: number[], k: number): void => {
        slope.push(
          (after[k]! - value[k]!) / HUMAN_SEQUENTIAL_CONVEX_EPSILON,
        );
      });
      moved[i] = x[i]!;
    }
    return value.map(
      (v: number, k: number): IHumanSequentialConvexRow => ({
        value: v,
        index: variables,
        slope: slopes[k]!,
      }),
    );
  };
}
