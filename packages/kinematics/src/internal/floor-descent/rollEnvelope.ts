import type { IRollPoint } from "./IRollPoint";

/** A point that bears until the body has turned by `end`. */
interface ISpan {
  end: number;
  point: IRollPoint;
}

const TURN: number = 2 * Math.PI;

/** Merge upper envelopes of projected sphere supports. Each overlap has at most two crossings. */
function merge(a: readonly ISpan[], b: readonly ISpan[]): ISpan[] {
  const out: ISpan[] = [];
  function append(point: IRollPoint, end: number): void {
    const last: ISpan | undefined = out.at(-1);
    if (last?.point === point) last.end = end;
    else out.push({ point, end });
  }
  let i: number = 0, j: number = 0, start: number = 0;
  while (start < TURN) {
    const left: ISpan = a[i]!, right: ISpan = b[j]!;
    const end: number = Math.min(left.end, right.end);
    const p: IRollPoint = left.point, q: IRollPoint = right.point;
    const x: number = p.cosine - q.cosine, y: number = p.sine - q.sine, r: number = q.radius - p.radius;
    const length: number = Math.hypot(x, y);
    if (Math.abs(r) >= length) append(r <= 0 ? p : q, end);
    else {
      // p wins within `opening` of the phase, including any wrap at zero.
      const phase: number = Math.atan2(y, x), opening: number = Math.acos(r / length);
      const from: number = (phase - opening + TURN) % TURN;
      const to: number = (phase + opening + TURN) % TURN;
      const first: number = Math.min(from, to), last: number = Math.max(from, to);
      const outside: IRollPoint = from > to ? p : q, inside: IRollPoint = from > to ? q : p;
      if (start < first) append(outside, Math.min(first, end));
      if (start < last && end > first) append(inside, Math.min(last, end));
      if (end > last) append(outside, end);
    }
    if (left.end === end) ++i;
    if (right.end === end) ++j;
    start = end;
  }
  return out;
}

/** For no slip the root's tangential advance per radian equals its signed height. */
export function rollEnvelope(
  points: readonly IRollPoint[],
): { spans: { point: IRollPoint; end: number; offset: number }[]; distance: number } {
  function hull(begin: number, end: number): ISpan[] {
    if (end === begin + 1) return [{ point: points[begin]!, end: TURN }];
    const mid: number = Math.floor((begin + end) / 2);
    return merge(hull(begin, mid), hull(mid, end));
  }
  let start: number = 0, distance: number = 0;
  const spans = points.length ? hull(0, points.length).map(({ point, end }: ISpan) => {
    const { cosine, sine, radius } = point;
    function primitive(a: number): number {
      return cosine * Math.sin(a) - sine * Math.cos(a) + radius * a;
    }
    const offset: number = distance - primitive(start);
    distance = offset + primitive(end);
    start = end;
    return { point, end, offset };
  }) : [];
  return { spans, distance };
}
