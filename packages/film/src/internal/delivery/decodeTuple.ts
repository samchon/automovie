import type { AutoMovieCompilerSide, IAutoMovieFilmDeliveryPlan } from "@automovie/interface";

import { linearTuple } from "./linearTuple";

// glTF f6925ecaa292 Specification.adoc:3400–3484. At STEP seams the exact
// key belongs to the new state, while the left limit holds its predecessor.
export function decodeTuple(
  channel: IAutoMovieFilmDeliveryPlan.IChannel,
  t: number,
  side?: AutoMovieCompilerSide,
): readonly number[] {
  const { times, values, interpolation } = channel;
  let lo: number = 0;
  let hi: number = times.length;
  while (lo < hi) {
    const mid: number = Math.floor((lo + hi) / 2);
    if (times[mid]! <= t) lo = mid + 1;
    else hi = mid;
  }
  const index: number = Math.max(0, lo - 1);
  const a: readonly number[] = values[index]!;
  if (interpolation === "STEP")
    return side === "left" && index > 0 && t === times[index] ? values[index - 1]! : a;
  const b: readonly number[] | undefined = values[index + 1];
  const width: number = interpolation === "CUBICSPLINE" ? a.length / 3 : a.length;
  if (!b || t <= times[index]!) return interpolation === "CUBICSPLINE" ? a.slice(width, width * 2) : a;
  const seconds: number = times[index + 1]! - times[index]!;
  const u: number = (t - times[index]!) / seconds;
  if (interpolation === "LINEAR") return linearTuple(channel.path[channel.path.length - 1]!, a, b, u);
  const square: number = u * u;
  const cube: number = square * u;
  const tuple: number[] = [];
  for (let i: number = 0; i < width; ++i)
    tuple.push((2 * cube - 3 * square + 1) * a[i + width]! + (cube - 2 * square + u) * seconds * a[i + 2 * width]! +
      (3 * square - 2 * cube) * b[i + width]! + (cube - square) * seconds * b[i]!);
  return tuple;
}
