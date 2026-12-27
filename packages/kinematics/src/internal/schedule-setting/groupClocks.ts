import type {
  IAutoMovieResolvedDuration,
  IAutoMovieResolvedStaging,
} from "@automovie/interface";

/**
 * Group moments whose elapsed time the author states, even when the group can move as a whole.
 *
 * Group zero has a stated origin. A fixed or wanted duration joins its ends in either
 * direction. A share follows its two bounds only once both run on the same clock.
 */
export function groupClocks(
  { moments, durations }: Pick<IAutoMovieResolvedStaging, "moments" | "durations">,
): Int32Array {
  const parent: Int32Array = Int32Array.from(moments, ({ second }, at) =>
    second === null ? at : 0,
  );
  const root = (at: number): number => {
    while (parent[at] !== at) {
      parent[at] = parent[parent[at]!]!;
      at = parent[at]!;
    }
    return at;
  };
  const join = (a: number, b: number): boolean => {
    const left: number = root(a);
    const right: number = root(b);
    if (left === right) return false;
    parent[Math.max(left, right)] = Math.min(left, right);
    return true;
  };
  for (const duration of durations)
    if (isStated(duration)) join(duration.from, duration.to);
  for (let changed: boolean = true; changed; ) {
    changed = false;
    for (const [at, { between }] of moments.entries())
      if (
        between !== null &&
        root(between.from) === root(between.to) &&
        join(at, between.from)
      )
        changed = true;
  }
  for (let at: number = 0; at < parent.length; ++at) parent[at] = root(at);
  return parent;
}

/** A duration decided by a moving distance has no elapsed time yet. */
function isStated(
  { least, most, prefers }: IAutoMovieResolvedDuration,
): boolean {
  return least === most ||
    typeof prefers === "number" ||
    (prefers !== null && prefers.type === "curve");
}
