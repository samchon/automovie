import type {
  IAutoMovieModelShapeExtrusion,
  IAutoMovieVector2,
} from "@automovie/interface";

import { weldDistance } from "../mesh-topology/weldDistance";

interface ISpan {
  left: number;
  right: number;
}

interface IEvent {
  readonly at: number;
  readonly span: ISpan;
  readonly enters: boolean;
}

/**
 * Trace the boundary of a union of axis-aligned openings. At a row change
 * only the symmetric difference of the covered intervals is horizontal.
 * Interior seams disappear before the outline is triangulated or scaled.
 */
export function rectangularHoles(
  rectangles: readonly IAutoMovieModelShapeExtrusion.IRectangle[],
): IAutoMovieVector2[][] {
  const events: IEvent[] = [];
  const xs: number[] = [];
  const ys: number[] = [];
  let sizeX = Infinity;
  let sizeY = Infinity;
  for (const { x, y, width, height } of rectangles) {
    const span = { left: x - width / 2, right: x + width / 2 };
    const start = y - height / 2;
    const end = y + height / 2;
    if (!(span.left < span.right && start < end) ||
        span.left === -Infinity || span.right === Infinity || start === -Infinity || end === Infinity)
      throw new RangeError("An opening needs two distinct sides on each axis");
    xs.push(span.left, span.right);
    ys.push(start, end);
    sizeX = Math.min(sizeX, width);
    sizeY = Math.min(sizeY, height);
    events.push({ at: start, span, enters: true }, { at: end, span, enters: false });
  }
  if (!events.length) return [];
  // Adjacent centres can compute the same side by different arithmetic.
  // Use the narrowest local feature, independent of the world translation.
  const horizontal = sides(xs, sizeX);
  const vertical = sides(ys, sizeY);
  events.sort((a, b) => a.at - b.at);
  const active = new Set<ISpan>();
  const edges = new Map<number, Map<number, IAutoMovieVector2>>();
  let below: ISpan[] = [];
  for (let i = 0; i < events.length;) {
    const y = vertical.get(events[i]!.at)!;
    while (i < events.length && vertical.get(events[i]!.at) === y) {
      const { span, enters } = events[i++]!;
      if (enters) {
        span.left = horizontal.get(span.left)!;
        span.right = horizontal.get(span.right)!;
        active.add(span);
      } else active.delete(span);
    }
    const above: ISpan[] = [];
    for (const span of [...active].sort((a, b) => a.left - b.left)) {
      const last = above.at(-1);
      if (last && last.right >= span.left) last.right = Math.max(last.right, span.right);
      else above.push({ ...span });
    }
    exposed(above, below, y, true);
    exposed(below, above, y, false);
    if (i < events.length) {
      const next = vertical.get(events[i]!.at)!;
      for (const { left, right } of above) {
        edge(left, next, left, y);
        edge(right, y, right, next);
      }
    }
    below = above;
  }
  const holes: IAutoMovieVector2[][] = [];
  for (const [y, row] of edges)
    for (const x of row.keys()) {
      let point = { x, y };
      const ring: IAutoMovieVector2[] = [];
      do {
        const at = edges.get(point.y)!;
        const next = at.get(point.x)!;
        at.delete(point.x);
        ring.push(point);
        point = next;
      } while (point.x !== x || point.y !== y);
      holes.push(ring.filter((_, i) => {
        const before = ring[(i + ring.length - 1) % ring.length]!;
        const after = ring[(i + 1) % ring.length]!;
        return before.x !== after.x && before.y !== after.y;
      }));
    }
  return holes;

  function edge(x: number, y: number, toX: number, toY: number): void {
    let row = edges.get(y);
    if (!row) edges.set(y, row = new Map());
    if (row.has(x)) throw new RangeError("Openings cannot meet at a single corner");
    row.set(x, { x: toX, y: toY });
  }

  function exposed(from: ISpan[], covered: ISpan[], y: number, forward: boolean): void {
    let i = 0;
    for (const { left, right } of from) {
      let x = left;
      while (i < covered.length && covered[i]!.right <= x) ++i;
      for (let j = i; j < covered.length && covered[j]!.left < right; ++j) {
        const mask = covered[j]!;
        if (mask.left > x) run(x, mask.left);
        x = Math.max(x, mask.right);
        if (x >= right) break;
      }
      if (x < right) run(x, right);
    }
    function run(a: number, b: number): void {
      if (forward) edge(a, y, b, y);
      else edge(b, y, a, y);
    }
  }
}

function sides(values: number[], size: number): Map<number, number> {
  const result = new Map<number, number>();
  const tolerance = weldDistance(size);
  let side = -Infinity;
  for (const value of values.sort((a, b) => a - b)) {
    if (value - side > tolerance) side = value;
    result.set(value, side);
  }
  return result;
}
