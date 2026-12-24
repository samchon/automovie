import type { IRollPoint } from "./IRollPoint";

interface ISpan {
  end: number;
  point: IRollPoint;
}

const turn = 2 * Math.PI;

/** For no slip the root's tangential advance per radian equals its signed height. */
export function rollEnvelope(points: readonly IRollPoint[]) {
  function hull(begin: number, end: number): ISpan[] {
    if (end === begin + 1) return [{ point: points[begin]!, end: turn }];
    const mid = Math.floor((begin + end) / 2);
    return merge(hull(begin, mid), hull(mid, end));
  }
  let start = 0, distance = 0;
  const spans = points.length ? hull(0, points.length).map(({ point, end }) => {
    const { cosine, sine, radius } = point;
    const primitive = (a: number) => cosine * Math.sin(a) - sine * Math.cos(a) + radius * a;
    const offset = distance - primitive(start);
    distance = offset + primitive(end);
    start = end;
    return { point, end, offset };
  }) : [];
  return { spans, distance };
}

/** Merge upper envelopes of projected sphere supports. Each overlap has at most two crossings. */
function merge(a: ISpan[], b: ISpan[]): ISpan[] {
  const out: ISpan[] = [];
  function append(point: IRollPoint, end: number): void {
    const last = out.at(-1);
    if (last?.point === point) last.end = end;
    else out.push({ point, end });
  }
  let i = 0, j = 0, start = 0;
  while (start < turn) {
    const left = a[i]!, right = b[j]!;
    const end = Math.min(left.end, right.end);
    const p = left.point, q = right.point;
    const x = p.cosine - q.cosine, y = p.sine - q.sine, r = q.radius - p.radius;
    const length = Math.hypot(x, y);
    if (Math.abs(r) >= length) append(r <= 0 ? p : q, end);
    else {
      // p wins over the interval phase 짹 opening, including any wrap at zero.
      const phase = Math.atan2(y, x), opening = Math.acos(r / length);
      const from = (phase - opening + turn) % turn;
      const to = (phase + opening + turn) % turn;
      const first = Math.min(from, to), last = Math.max(from, to);
      const outside = from > to ? p : q, inside = from > to ? q : p;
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
