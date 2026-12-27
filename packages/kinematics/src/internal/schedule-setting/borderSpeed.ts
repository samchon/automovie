import type {
  AutoMovieCompilerSide,
  IAutoMovieResolvedStatement,
} from "@automovie/interface";

/**
 * How fast the second side of a relation goes along the normal of the first one just outside of its time,
 * metres per second, or `null` where the relation states no such speed.
 *
 * Just before it begins both sides close in with the stated speed, and just after it ends they part with it.
 */
export function borderSpeed(
  { statement, from, to }: IAutoMovieResolvedStatement,
  seconds: Float64Array,
  second: number,
  side: AutoMovieCompilerSide,
): number | null {
  if (statement.type !== "relation") return null;
  if (side === "left") {
    const speed: number | undefined = seconds[from] === second
      ? statement.begin?.speed
      : undefined;
    return speed === undefined ? null : -speed;
  }
  return seconds[to] === second ? (statement.end?.speed ?? null) : null;
}
