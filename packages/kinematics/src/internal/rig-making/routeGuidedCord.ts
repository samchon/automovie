import {
  AutoMovieGeometryMath as M,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieVector2,
  IAutoMovieVector3,
} from "@automovie/interface";

/** A round guide in model space: sphere when `axis` is `null`, infinite cylinder otherwise. */
export interface IGuidedRound {
  readonly at: IAutoMovieVector3;
  readonly radius: number;
  readonly axis: IAutoMovieVector3 | null;
  readonly side: IAutoMovieVector3 | null;
}

/** A straight stretch between anchors or tangent contact points. */
export interface IRoutedCordSpan {
  readonly type: "span";
  readonly from: IAutoMovieVector3;
  readonly to: IAutoMovieVector3;
  readonly length: number;
}

/** A circular or helical wrap arc on a round guide. */
export interface IRoutedCordArc {
  readonly type: "arc";
  readonly from: IAutoMovieVector3;
  readonly to: IAutoMovieVector3;
  readonly length: number;
  readonly turn: number;
  readonly radius: number;
  readonly at: (share: number) => IAutoMovieVector3;
  readonly tangent: (share: number) => IAutoMovieVector3;
}

/** Shortest taut path from `from` to `to` passing ordered round guides. */
export interface IRoutedCord {
  readonly length: number;
  readonly pieces: readonly (IRoutedCordSpan | IRoutedCordArc)[];
}

/** Rounded operations per piece behind the multi-guide stopping tolerance. */
const OPERATIONS: number = 32;

/** Maximum alternating sweeps for multi-guide relaxation. */
const ROUNDS: number = 256;

/** Relative threshold for nearly collinear cross products, matching geometry weld scale. */
const THIN: number = 1e-12;

/**
 * Lay the shortest taut path from `from` to `to` passing `guides` in order.
 *
 * Follows MuJoCo `mju_wrap` (`wrap_circle`, `length_circle`, `is_intersect`) for
 * each round guide and alternating tangent relaxation when multiple guides follow
 * one another, matching `@automovie/geometry`'s `tautLine` / `touchRound` / `wrapCircle`.
 */
export function routeGuidedCord(
  from: IAutoMovieVector3,
  to: IAutoMovieVector3,
  guides: readonly IGuidedRound[],
): IRoutedCord {
  const count: number = guides.length;
  if (count === 0) {
    const length: number = V.distance(from, to);
    return {
      length,
      pieces: [{ type: "span", from, to, length }],
    };
  }
  if (count === 1) {
    const arc: IRoutedCordArc | null = touchGuide(guides[0]!, from, to);
    return buildRouted(from, to, [arc]);
  }
  const touched: (IRoutedCordArc | null)[] = new Array<IRoutedCordArc | null>(
    count,
  ).fill(null);
  const rightPoints: IAutoMovieVector3[] = new Array<IAutoMovieVector3>(count);
  let known: number = Infinity;
  for (let round: number = 0; ; ++round) {
    let rightActive: IAutoMovieVector3 = to;
    for (let i: number = count - 1; i >= 0; --i) {
      rightPoints[i] = rightActive;
      const arc: IRoutedCordArc | null = touched[i]!;
      if (arc !== null) rightActive = arc.from;
    }
    let leftActive: IAutoMovieVector3 = from;
    for (let i: number = 0; i < count; ++i) {
      const arc: IRoutedCordArc | null = touchGuide(
        guides[i]!,
        leftActive,
        rightPoints[i]!,
      );
      touched[i] = arc;
      if (arc !== null) leftActive = arc.to;
    }
    let total: number = 0;
    let pieceCount: number = 0;
    let coupled: boolean = false;
    let at: IAutoMovieVector3 = from;
    let prevWasArc: boolean = false;
    for (let i: number = 0; i < count; ++i) {
      const arc: IRoutedCordArc | null = touched[i]!;
      if (arc === null) continue;
      if (prevWasArc) coupled = true;
      total += V.distance(at, arc.from);
      ++pieceCount;
      total += arc.length;
      ++pieceCount;
      at = arc.to;
      prevWasArc = true;
    }
    total += V.distance(at, to);
    ++pieceCount;
    const bound: number = Number.EPSILON * OPERATIONS * pieceCount * Math.max(1, total);
    if (
      !coupled ||
      Math.abs(total - known) <= bound ||
      round === ROUNDS ||
      total === Infinity
    )
      return buildRouted(from, to, touched);
    known = total;
  }
}

function buildRouted(
  from: IAutoMovieVector3,
  to: IAutoMovieVector3,
  touched: readonly (IRoutedCordArc | null)[],
): IRoutedCord {
  const pieces: (IRoutedCordSpan | IRoutedCordArc)[] = [];
  let at: IAutoMovieVector3 = from;
  let total: number = 0;
  for (let i: number = 0; i < touched.length; ++i) {
    const arc: IRoutedCordArc | null = touched[i]!;
    if (arc === null) continue;
    const spanLength: number = V.distance(at, arc.from);
    pieces.push({ type: "span", from: at, to: arc.from, length: spanLength });
    total += spanLength;
    pieces.push(arc);
    total += arc.length;
    at = arc.to;
  }
  const endLength: number = V.distance(at, to);
  pieces.push({ type: "span", from: at, to, length: endLength });
  total += endLength;
  return { length: total, pieces };
}

function touchGuide(
  guide: IGuidedRound,
  from: IAutoMovieVector3,
  to: IAutoMovieVector3,
): IRoutedCordArc | null {
  const p: IAutoMovieVector3 = V.subtract(from, guide.at);
  const q: IAutoMovieVector3 = V.subtract(to, guide.at);
  let across: IAutoMovieVector3;
  if (guide.axis !== null) across = guide.axis;
  else {
    const normal: IAutoMovieVector3 = V.cross(p, q);
    const thin: number = THIN * V.length(p) * V.length(q);
    const over: IAutoMovieVector3 = guide.side !== null
      ? V.cross(p, guide.side)
      : normal;
    across = V.length(normal) > thin
      ? V.normalize(normal)
      : V.length(over) > 0
        ? V.normalize(over)
        : V.length(p) > 0
          ? orthogonalBasis(V.normalize(p)).u
          : { x: 0, y: 1, z: 0 };
  }
  const { u, v } = orthogonalBasis(across);
  const flat = (point: IAutoMovieVector3): IAutoMovieVector2 => ({
    x: V.dot(point, u),
    y: V.dot(point, v),
  });
  const a: IAutoMovieVector2 = flat(p);
  const b: IAutoMovieVector2 = flat(q);
  const rawSide: IAutoMovieVector2 | null = guide.side !== null
    ? flat(guide.side)
    : null;
  const wrap = wrapCircle(
    a,
    b,
    guide.radius,
    rawSide !== null && (rawSide.x !== 0 || rawSide.y !== 0) ? rawSide : null,
  );
  if (wrap === null) return null;
  const arc: number = guide.radius * Math.abs(wrap.turn);
  const before: number = M.hypot(wrap.from.x - a.x, wrap.from.y - a.y);
  const after: number = M.hypot(b.x - wrap.to.x, b.y - wrap.to.y);
  const whole: number = before + arc + after;
  const low: number = V.dot(p, across);
  const rise: number = V.dot(q, across) - low;
  const start: number = M.atan2(wrap.from.y, wrap.from.x);
  const at = (share: number): IAutoMovieVector3 => {
    const angle: number = start + share * wrap.turn;
    return V.addScaled(
      V.addScaled(
        V.addScaled(guide.at, u, guide.radius * M.cos(angle)),
        v,
        guide.radius * M.sin(angle),
      ),
      across,
      low + (whole > 0 ? rise * ((before + share * arc) / whole) : 0),
    );
  };
  return {
    type: "arc",
    from: before === 0 ? from : at(0),
    to: after === 0 ? to : at(1),
    length: M.hypot(arc, whole > 0 ? rise * (arc / whole) : 0),
    turn: Math.abs(wrap.turn),
    radius: guide.radius,
    at,
    tangent(share: number): IAutoMovieVector3 {
      const angle: number = start + share * wrap.turn;
      const run: number = guide.radius * wrap.turn;
      return V.normalize(
        V.addScaled(
          V.addScaled(
            V.scale(u, -run * M.sin(angle)),
            v,
            run * M.cos(angle),
          ),
          across,
          whole > 0 ? rise * (arc / whole) : 0,
        ),
      );
    },
  };
}

function orthogonalBasis(
  axis: IAutoMovieVector3,
): { readonly u: IAutoMovieVector3; readonly v: IAutoMovieVector3 } {
  const ax: number = Math.abs(axis.x);
  const ay: number = Math.abs(axis.y);
  const az: number = Math.abs(axis.z);
  const seed: IAutoMovieVector3 = ax <= ay && ax <= az
    ? { x: 1, y: 0, z: 0 }
    : ay <= az
      ? { x: 0, y: 1, z: 0 }
      : { x: 0, y: 0, z: 1 };
  const u: IAutoMovieVector3 = V.normalize(V.cross(axis, seed));
  const v: IAutoMovieVector3 = V.cross(axis, u);
  return { u, v };
}

function wrapCircle(
  a: IAutoMovieVector2,
  b: IAutoMovieVector2,
  radius: number,
  side: IAutoMovieVector2 | null,
): {
  readonly from: IAutoMovieVector2;
  readonly to: IAutoMovieVector2;
  readonly turn: number;
} | null {
  const aa: number = a.x * a.x + a.y * a.y;
  const bb: number = b.x * b.x + b.y * b.y;
  const rr: number = radius * radius;
  const dx: number = b.x - a.x;
  const dy: number = b.y - a.y;
  const dd: number = dx * dx + dy * dy;
  if (!(radius > 0) || aa < rr || bb < rr || dd === 0) return null;
  const share: number = Math.max(0, Math.min(1, -(dx * a.x + dy * a.y) / dd));
  const x: number = a.x + share * dx;
  const y: number = a.y + share * dy;
  const clear: boolean = x * x + y * y >= rr;
  const around: number | null = side !== null
    ? winding(a, side) + winding(side, b)
    : null;
  if (clear && (around === null || Math.abs(around - winding(a, b)) < Math.PI))
    return null;
  const s: number = Math.sqrt(aa - rr);
  const t: number = Math.sqrt(bb - rr);
  const ways = ([1, -1] as const).map((sign) => {
    const from: IAutoMovieVector2 = {
      x: (a.x * rr - sign * radius * a.y * s) / aa,
      y: (a.y * rr + sign * radius * a.x * s) / aa,
    };
    const to: IAutoMovieVector2 = {
      x: (b.x * rr + sign * radius * b.y * t) / bb,
      y: (b.y * rr - sign * radius * b.x * t) / bb,
    };
    const angle: number = Math.abs(winding(from, to));
    const back: boolean = angle > Math.sqrt(THIN) &&
      sign * (from.x * to.y - from.y * to.x) < 0;
    return {
      from,
      to,
      turn: sign * (back ? 2 * Math.PI - angle : angle),
      crossed: crosses(a, from, b, to),
      chord: (from.x - to.x) * (from.x - to.x) + (from.y - to.y) * (from.y - to.y),
    };
  });
  const [ahead, astern] = [ways[0]!, ways[1]!];
  const way = around !== null
    ? around > 0
      ? ahead
      : astern
    : astern.crossed || (!ahead.crossed && ahead.chord < astern.chord)
      ? ahead
      : astern;
  return way.crossed ? null : { from: way.from, to: way.to, turn: way.turn };
}

function winding(p: IAutoMovieVector2, q: IAutoMovieVector2): number {
  return M.atan2(p.x * q.y - p.y * q.x, p.x * q.x + p.y * q.y);
}

function crosses(
  a: IAutoMovieVector2,
  b: IAutoMovieVector2,
  c: IAutoMovieVector2,
  d: IAutoMovieVector2,
): boolean {
  const ux: number = b.x - a.x;
  const uy: number = b.y - a.y;
  const vx: number = d.x - c.x;
  const vy: number = d.y - c.y;
  const determinant: number = vy * ux - vx * uy;
  if (determinant === 0) return false;
  const wx: number = a.x - c.x;
  const wy: number = a.y - c.y;
  const on: number = (vx * wy - vy * wx) / determinant;
  const other: number = (ux * wy - uy * wx) / determinant;
  return on >= 0 && on < 1 && other >= 0 && other < 1;
}
