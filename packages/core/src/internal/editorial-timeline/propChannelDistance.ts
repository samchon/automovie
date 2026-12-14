import type {
  IAutoMovieNodeChannel,
  IAutoMovieViolationCollector,
} from "@automovie/interface";

/**
 * Compare magnitudes in channel units, using the sign-invariant short rotation
 * arc for unit quaternions.
 */
export function propChannelDistance(
  component: IAutoMovieNodeChannel["path"],
  left: number[],
  right: number[],
  path: string,
  out: IAutoMovieViolationCollector,
): number | undefined {
  if (component === "rotation") {
    const a: number = Math.hypot(...left);
    const b: number = Math.hypot(...right);
    const count: number = out.items.length;
    out.unitQuaternion(
      path,
      { x: left[0]!, y: left[1]!, z: left[2]!, w: left[3]! },
      "outgoing prop rotation",
    );
    out.unitQuaternion(
      path,
      { x: right[0]!, y: right[1]!, z: right[2]!, w: right[3]! },
      "incoming prop rotation",
    );
    if (out.items.length !== count) return undefined;
    const delta: number[] = left.map(
      (v: number, i: number): number => v / a - right[i]! / b,
    );
    const sum: number[] = left.map(
      (v: number, i: number): number => v / a + right[i]! / b,
    );
    // The two chord lengths are proportional to sine and cosine of a
    // quarter angle. Choosing the shorter chord folds antipodal signs.
    const difference: number = Math.hypot(...delta);
    const addition: number = Math.hypot(...sum);
    return (
      4 *
      Math.atan2(Math.min(difference, addition), Math.max(difference, addition))
    );
  }
  if (left.length !== right.length) {
    out.push(
      "type",
      path,
      "prop morph samples must have the same target count",
      right.length,
    );
    return undefined;
  }

  if (component === "translation")
    return Math.hypot(
      left[0]! - right[0]!,
      left[1]! - right[1]!,
      left[2]! - right[2]!,
    );
  let max: number = 0;
  for (let i: number = 0; i < left.length; i++)
    max = Math.max(max, Math.abs(left[i]! - right[i]!));
  return max;
}
