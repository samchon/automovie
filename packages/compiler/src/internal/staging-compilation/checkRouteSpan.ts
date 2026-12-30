/**
 * Check a continuous piece using an upper bound on relative speed. A sampled
 * distance of zero witnesses contact. A positive gap only proves separation
 * when neither end can be reached from the midpoint within that gap.
 */
export function checkRouteSpan(
  start: number,
  end: number,
  speed: number | undefined,
  timeTolerance: number,
  distance: (second: number) => number | undefined,
  limit: number = 4096,
): "clear" | "missed" | "undecided" {
  const visit = (from: number, to: number): "clear" | "missed" | "undecided" => {
    const middle = from + (to - from) / 2;
    if (limit <= 0 || middle <= from || middle >= to) return "undecided";
    --limit;
    const gap = distance(middle);
    if (gap === 0) return "missed";
    if (gap === undefined || speed === undefined || speed < 0)
      return "undecided";
    const reach = speed * Math.max(middle - from, to - middle);
    if (gap > reach + 16 * Number.EPSILON * Math.max(1, reach)) return "clear";
    if (to - from <= timeTolerance) return "undecided";
    const left = visit(from, middle);
    if (left === "missed") return left;
    const right = visit(middle, to);
    return right === "clear" ? left : right;
  };
  return visit(start, end);
}
