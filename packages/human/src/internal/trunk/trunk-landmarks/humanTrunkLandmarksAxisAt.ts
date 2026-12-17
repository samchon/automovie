import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanTrunkLandmarks,
} from "@automovie/interface";

/**
 * The column's axis at a height, interpolated between its samples and held
 * beyond them.
 *
 * @param landmarks The trunk's landmarks, of which only the axis is read.
 * @param y Height, mm.
 * @returns The axis point `[x, y, 0]`, mm.
 */
export function humanTrunkLandmarksAxisAt(
  landmarks: Pick<IAutoMovieHumanTrunkLandmarks, "axis">,
  y: number,
): AutoMovieVector3Tuple {
  const a: [number, number][] = landmarks.axis;
  if (y <= a[0]![0]) return [a[0]![1], y, 0];

  for (let i: number = 1; i < a.length; i++)
    if (y <= a[i]![0]) {
      const f: number = (y - a[i - 1]![0]) / (a[i]![0] - a[i - 1]![0]);
      return [a[i - 1]![1] + f * (a[i]![1] - a[i - 1]![1]), y, 0];
    }
  return [a[a.length - 1]![1], y, 0];
}
