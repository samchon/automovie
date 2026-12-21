import type { IAutoMovieGarmentSeam } from "@automovie/interface";

import type { ICutRun } from "./ICutRun";
import type { ICutSide } from "./ICutSide";
import type { ICutStitch } from "./ICutStitch";
import { cutSide } from "./cutSide";

// GarmentCode d44962997902 pygarment/garmentcode/connector.py:7-119.
// Match the union of the relative subdivisions, restarting at every notch.
export function cutStitch(
  seam: IAutoMovieGarmentSeam,
  runs: ReadonlyMap<string, Map<string, ICutRun>>,
  spacing?: number,
): ICutStitch {
  const a: ICutSide = cutSide(seam.a, runs);
  const b: ICutSide = cutSide(seam.b, runs);
  if (seam.ease !== "spread" && Math.abs(a.length - b.length - (seam.ease ?? 0)) > 2e-12)
    throw new RangeError(`Ease mismatch on seam ${seam.id}`);
  if ((seam.a[0]!.to - seam.a[0]!.from) * (seam.b[0]!.to - seam.b[0]!.from) >= 0)
    throw new RangeError(`Seam ${seam.id} must join oppositely directed runs`);
  const pairs: { a: number; b: number; id: string | null }[] = [];
  for (const [id, distance] of a.marks) {
    const other: number | undefined = b.marks.get(id) ?? (seam.mark ? distance : undefined);
    if (other === undefined || other > b.length + 2e-12)
      throw new RangeError(`Unpaired notch ${id}`);
    if (seam.mark && !b.marks.has(id)) station(b, other, id);
    pairs.push({ a: distance, b: other, id });
  }
  for (const id of b.marks.keys())
    if (!a.marks.has(id)) throw new RangeError(`Unpaired notch ${id}`);
  pairs.sort((p: { a: number }, q: { a: number }): number => p.a - q.a);
  if (pairs[0]?.a !== 0) pairs.unshift({ a: 0, b: 0, id: null });
  if (pairs[pairs.length - 1]!.a !== a.length) pairs.push({ a: a.length, b: b.length, id: null });
  const result: ICutStitch = { id: seam.id, a: [], b: [], notches: [] };
  for (let i: number = 1; i < pairs.length; ++i) {
    const left = pairs[i - 1]!;
    const right = pairs[i]!;
    const da: number = right.a - left.a;
    const db: number = right.b - left.b;
    if (!(da > 0 && db > 0)) throw new RangeError(`Notches out of order on ${seam.id}`);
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

  function station(side: ICutSide, distance: number, mark?: string): { index: number } {
    for (const part of side.spans) {
      if (distance > part.end + 2e-12) continue;
      const { run, from, to } = part;
      let at: number = from + (to - from) * ((distance - part.start) / (part.end - part.start));
      for (const t of run.stations.keys())
        if (Math.abs(t - at) * run.length <= 2e-12) {
          at = t;
          break;
        }
      if (mark) run.notches.push({ id: mark, at });
      const vertex: { index: number } = run.stations.get(at) ?? { index: -1 };
      run.stations.set(at, vertex);
      return vertex;
    }
    throw new RangeError(`Station outside seam ${seam.id}`);
  }
}
