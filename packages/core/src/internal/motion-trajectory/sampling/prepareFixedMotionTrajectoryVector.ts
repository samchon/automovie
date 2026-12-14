import type { IAutoMovieMotionTrajectoryInterval } from "@automovie/interface";

/**
 * Stage the Hermite coefficients using the retained interval's seconds.
 *
 * The reader evaluates the state components `[offset, offset + width)` only,
 * so a consumer of one block of a stacked state, such as one agent of a crowd,
 * reads its own components and none of the others. Each component's value is
 * the same expression the whole vector evaluates.
 */
export function prepareFixedMotionTrajectoryVector(
  interval: IAutoMovieMotionTrajectoryInterval,
): (t: number, offset: number, width: number) => number[] {
  const { start, end, startState, endState, first, last } = interval;
  if (startState.length === 0) return (): number[] => [];
  const duration: number = end - start;
  // A finite weighted tangent can still overflow before its weight is applied.
  const rateLimit: number | undefined =
    duration <= 1 ? undefined : Number.MAX_VALUE / duration;
  const scaled: boolean =
    rateLimit === undefined ||
    (!first.some((rate: number): boolean => Math.abs(rate) >= rateLimit) &&
      !last.some((rate: number): boolean => Math.abs(rate) >= rateLimit));
  const outgoing: readonly number[] = scaled
    ? first.map((rate: number): number => duration * rate)
    : first;
  const incoming: readonly number[] = scaled
    ? last.map((rate: number): number => duration * rate)
    : last;
  return (t: number, offset: number, width: number): number[] => {
    const stop: number = offset + width;
    if (t >= end) return endState.slice(offset, stop);
    if (t <= start) return startState.slice(offset, stop);
    const u: number = (t - start) / duration;
    const v: number = 1 - u;
    const u2: number = u * u;
    const v2: number = v * v;
    const twice: number = 2 * u;
    // Factor the Hermite basis used by Godot's glTF interpolator (MIT).
    // https://github.com/godotengine/godot/blob/7c97c297793ce4711679491d34693a5719a79ebe/modules/gltf/gltf_document.cpp#L4986
    const h00: number = v2 * (1 + twice);
    const h01: number = u2 * (3 - twice);
    let h10: number = u * v2;
    let h11: number = -u2 * v;
    if (!scaled) {
      h10 *= duration;
      h11 *= duration;
    }
    const values: number[] = [];
    for (let index: number = offset; index < stop; ++index)
      values.push(
        h00 * startState[index]! +
          h10 * outgoing[index]! +
          h01 * endState[index]! +
          h11 * incoming[index]!,
      );
    return values;
  };
}
