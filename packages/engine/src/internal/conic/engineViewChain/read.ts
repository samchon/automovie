import type {
  AutoMovieVector2Tuple,
  IAutoMovieViewChain,
} from "@automovie/interface";

import { cross } from "./cross";
import { evaluate } from "./evaluate";

/**
 * Find where a phase's ray meets the chain.
 *
 * The one owner of phase reduction, arc lookup and point. Returns `null` for a
 * faulted chain or no admitted root.
 */
export function read(
  section: IAutoMovieViewChain.ISection,
  phi: number,
): IAutoMovieViewChain.IRead | null {
  if (section.fault !== null) return null;
  const arcs: IAutoMovieViewChain.IArc[] = section.arcs;
  const first: number = arcs[0]!.span[0];
  const turn: number = 2 * Math.PI;
  let offset: number = (phi - first) % turn;
  if (offset < 0) offset += turn;
  const p: number = first + offset;

  // The last arc whose span starts at or before p: a join phase reads the arc starting there.
  let lo: number = 0;
  let hi: number = arcs.length - 1;
  while (lo < hi) {
    const mid: number = (lo + hi + 1) >> 1;
    if (arcs[mid]!.span[0] <= p) lo = mid;
    else hi = mid - 1;
  }
  const index: number = lo;
  const arc: IAutoMovieViewChain.IArc = arcs[index]!;
  if (p > arc.span[1]) return null;
  const d: AutoMovieVector2Tuple = [Math.cos(p), Math.sin(p)];
  const alpha: number = cross(d, arc.start);
  const beta: number = cross(d, arc.control);
  const gamma: number = cross(d, arc.end);

  // alpha (1 - t)^2 + 2 w beta t (1 - t) + gamma t^2 = 0, as A t^2 + B t + C = 0.
  const A: number = alpha - 2 * arc.weight * beta + gamma;
  const B: number = 2 * arc.weight * beta - 2 * alpha;
  const C: number = alpha;
  const roots: number[] = [];
  if (Math.abs(A) <= 1e-15 * (Math.abs(B) + Math.abs(C))) {
    if (B !== 0) roots.push(-C / B);
  } else {
    const disc: number = B * B - 4 * A * C;
    if (disc >= 0) {
      const q: number = -0.5 * (B + (B < 0 ? -1 : 1) * Math.sqrt(disc));
      roots.push(q / A);
      if (q !== 0) roots.push(C / q);
    }
  }
  let best: IAutoMovieViewChain.IRead | null = null;
  let along: number = -Infinity;
  const join: IAutoMovieViewChain.IJoin = section.joins[index]!;
  const sided: boolean = p === arc.span[0] && join.before !== join.after;
  for (const t of roots) {
    if (t < -1e-12 || t > 1 + 1e-12) continue;
    const clamped: number = Math.min(1, Math.max(0, t));
    const point: AutoMovieVector2Tuple = evaluate(arc, clamped);
    const reach: number = point[0] * d[0] + point[1] * d[1];
    if (reach > 0 && reach > along) {
      along = reach;
      best = { index, t: clamped, point, sided };
    }
  }
  return best;
}
