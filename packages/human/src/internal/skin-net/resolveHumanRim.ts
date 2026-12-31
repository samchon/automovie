import type { IHumanSurfaceNet } from "../profile-loft/IHumanSurfaceNet";
import type { IHumanRim } from "./IHumanRim";

/**
 * Walk the subdivision of each wall from its common knots. The keys are
 * physical rows. Neither the direction of the splitting edge nor the
 * order in which it was meshed has to agree with the anatomical walk.
 *
 * Return null for an ambiguous path. A split of another connector, or
 * one whose children are already common knots, has no work here.
 */
export function resolveHumanRim(
  net: IHumanSurfaceNet,
  name: string,
  count: number,
): IHumanRim | null {
  const pair = net.rims[name];
  if (!pair) return null;
  const [upper, lower] = pair;
  const last = upper.length - 1;
  const shared = name === "lip" || name === "slit";
  if (last < (shared ? 2 : 1) || lower.length !== upper.length ||
    (upper[0] === lower[0]) !== shared || (upper[last] === lower[last]) !== shared)
    return null;
  const seen = new Set<number>();
  const accept = (v: number): boolean => {
    if (v < 0 || v >= count || seen.has(v)) return false;
    seen.add(v);
    return true;
  };
  for (const v of upper) if (!accept(v)) return null;
  for (let i = shared ? 1 : 0; i <= last - Number(shared); ++i)
    if (!accept(lower[i]!)) return null;

  const splits: IHumanRim["splits"] = [];
  const walk = (knots: Int32Array): number[] | null => {
    const next = new Map<number, { end: number; root: number; from: number; to: number }>();
    const divided = new Set<number>();
    for (let i = 0; i < last; ++i)
      next.set(knots[i]!, { end: knots[i + 1]!, root: i, from: 0, to: 1 });
    for (const path of net.splits) {
      const n = path.length - 1;
      if (n < 2) return null;
      const a = path[0]!, b = path[n]!;
      const key = Math.min(a, b) * count + Math.max(a, b);
      if (divided.has(key)) return null;
      const reverse = next.get(b)?.end === a;
      const edge = next.get(reverse ? b : a);
      if (!edge || edge.end !== (reverse ? a : b)) continue;
      divided.add(key);
      const { root, from, to } = edge;
      let start = reverse ? b : a;
      let t = from;
      for (let i = 1; i <= n; ++i) {
        const end = path[reverse ? n - i : i]!;
        const stop = i === n ? to : from + (to - from) * i / n;
        if (!(stop > t)) return null;
        if (i < n) {
          if (!accept(end)) return null;
          splits.push([end, knots[root]!, knots[root + 1]!, stop]);
        }
        next.set(start, { end, root, from: t, to: stop });
        start = end;
        t = stop;
      }
    }
    const line = [knots[0]!];
    for (let v = knots[0]!; v !== knots[last]!;) {
      const edge = next.get(v);
      if (!edge || line.length > next.size) return null;
      v = edge.end;
      line.push(v);
    }
    return line;
  };
  const a = walk(upper);
  const b = walk(lower);
  return a && b ? { upper: a, lower: b, splits } : null;
}
