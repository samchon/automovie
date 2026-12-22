import type { ICutSide } from "./ICutSide";
import type { ICutStitch } from "./ICutStitch";

/**
 * Match two sewn sides station by station, and restart at every notch.
 *
 * GarmentCode d44962997902 pygarment/garmentcode/connector.py:7-119. Match the
 * union of the relative subdivisions. Any difference in length is spread evenly
 * between two notches.
 *
 * @param mark Whether `b` receives each notch of `a` at the same distance.
 */
export function cutPairs(
  id: string,
  a: ICutSide,
  b: ICutSide,
  mark: boolean,
  spacing?: number,
): ICutStitch {
  const pairs: { a: number; b: number; id: string | null }[] = [];
  for (const [notch, distance] of a.marks) {
    const other: number | undefined = b.marks.get(notch) ?? (mark ? distance : undefined);
    if (other === undefined || other > b.length + 2e-12)
      throw new RangeError(`Unpaired notch ${notch}`);
    if (mark && !b.marks.has(notch)) station(b, other, notch);
    pairs.push({ a: distance, b: other, id: notch });
  }
  for (const notch of b.marks.keys())
    if (!a.marks.has(notch)) throw new RangeError(`Unpaired notch ${notch}`);
  pairs.sort((p: { a: number }, q: { a: number }): number => p.a - q.a);
  if (pairs[0]?.a !== 0) pairs.unshift({ a: 0, b: 0, id: null });
  if (pairs[pairs.length - 1]!.a !== a.length) pairs.push({ a: a.length, b: b.length, id: null });
  const result: ICutStitch = { id, a: [], b: [], notches: [] };
  for (let i: number = 1; i < pairs.length; ++i) {
    const left = pairs[i - 1]!;
    const right = pairs[i]!;
    const da: number = right.a - left.a;
    const db: number = right.b - left.b;
    if (da <= 0 || db <= 0) throw new RangeError(`Notches out of order on ${id}`);
    const stops: number[] = [0, 1];
    for (const t of a.breaks) if (t > left.a && t < right.a) stops.push((t - left.a) / da);
    for (const t of b.breaks) if (t > left.b && t < right.b) stops.push((t - left.b) / db);
    // Subdivide each interval between compulsory corners independently. A
    // separate grid across the whole seam can land arbitrarily near a corner.
    const length: number = Math.max(da, db);
    stops.sort((x: number, y: number): number => x - y);
    let last: number = 0;
    if (i === 1) {
      result.a.push(station(a, left.a));
      result.b.push(station(b, left.b));
      result.notches.push(left.id);
    }
    for (const t of stops) {
      if ((t - last) * length <= 2e-12 || (t < 1 && (1 - t) * length <= 2e-12)) continue;
      const steps: number = spacing ? Math.ceil((t - last) * length / spacing) : 1;
      if (steps >= 0xffffffff) throw new RangeError("Too many seam stations");
      for (let j: number = 1; j < steps; ++j) {
        const at: number = last + (t - last) * (j / steps);
        result.a.push(station(a, left.a + at * da));
        result.b.push(station(b, left.b + at * db));
        result.notches.push(null);
      }
      result.a.push(station(a, left.a + t * da));
      result.b.push(station(b, left.b + t * db));
      result.notches.push(t === 1 ? right.id : null);
      last = t;
    }
  }
  return result;

  function station(side: ICutSide, distance: number, notch?: string): { index: number } {
    for (const part of side.spans) {
      if (distance > part.end + 2e-12) continue;
      const { run, from, to } = part;
      let at: number = from + (to - from) * ((distance - part.start) / (part.end - part.start));
      for (const t of run.stations.keys())
        if (Math.abs(t - at) * run.length <= 2e-12) {
          at = t;
          break;
        }
      if (notch) run.notches.push({ id: notch, at });
      const vertex: { index: number } = run.stations.get(at) ?? { index: -1 };
      run.stations.set(at, vertex);
      return vertex;
    }
    throw new RangeError(`Station outside seam ${id}`);
  }
}
