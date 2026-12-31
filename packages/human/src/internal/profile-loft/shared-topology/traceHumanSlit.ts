import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanSkinSketch } from "../IHumanSkinSketch";
import type { IHumanJoinSite } from "../face/IHumanJoinSite";
import type { intersectHumanSkinStrip } from "../face/intersectHumanSkinStrip";
import { mixPoint } from "./mixPoint";

/**
 * Keep the closed contact at column three. The distance to the oral
 * lining varies across the parted roof and floor. Reserve one interval
 * before their first crossing for the turn into the vestibule.
 */
export function traceHumanSlit(
  slit: IHumanSkinSketch, count: number, lining: ReturnType<typeof intersectHumanSkinStrip>,
): { courses: IHumanJoinSite[][]; entries: (IHumanJoinSite | undefined)[] } {
  const mid: number = (slit.rows.length - 1) / 2;
  const n: number = slit.rows[0]!.length;
  const rear: number = n / 2;
  const contact: number = 3;
  const courses = Array.from({ length: rear - contact }, (): IHumanJoinSite[] => []);
  const entries = new Array<IHumanJoinSite | undefined>(count).fill(undefined);
  const stops: number[] = [];
  for (let k = 0; k < count; ++k) {
    const side = count / 4 - Math.min(k, count - k);
    const corner = Math.abs(side) === count / 4;
    const row = mid + (corner ? Math.sign(side) * mid : side);
    const ring = slit.rows[row]!;
    const column = (i: number): number => k < count / 2 ? i : n - i;
    const read = (i: number): AutoMovieVector3Tuple => {
      if (!corner) return ring[column(i)]!;
      if (i === contact) return k === 0 ? slit.end! : slit.start!;
      return mixPoint(ring[i]!, ring[n - i]!, 0.5);
    };
    let stop: number = rear;
    let previous = read(contact);
    for (let i = contact + 1; i <= rear; ++i) {
      const next = read(i);
      const hit = lining(previous, next);
      if (hit && i - 1 + hit.along > contact) {
        if (!corner) entries[k] = hit;
        stop = i - 1 + hit.along;
        break;
      }
      previous = next;
    }
    stops.push(stop);
    for (let j = 0; j < courses.length; ++j) {
      const u = contact + (stop - contact) * j / courses.length;
      const i = Math.floor(u);
      const point = u === i ? read(i) : mixPoint(read(i), read(i + 1), u - i);
      courses[j]!.push({ point, station: row, share: corner ? 0.5 : column(u) / n });
    }
  }
  // The lateral ends of the slit can finish outside the lining. Continue
  // the same intersection round its rear turn, from each sheet to the
  // shared rear column. Each transverse chord is a ruling of the slit.
  for (const corner of [0, count / 2]) {
    const step = corner === 0 ? -1 : 1;
    for (const direction of [-1, 1]) {
      const index = (i: number) => (corner + direction * i + count) % count;
      let first = 1;
      while (first <= count / 4 && !entries[index(first)]) ++first;
      if (first > count / 4) continue;
      const start = stops[index(first)]!;
      for (let i = 0; i < first; ++i) {
        const k = index(i);
        if (entries[k]) continue;
        const u = rear + (k < count / 2 ? -1 : 1) * (rear - start) * i / first;
        const c = Math.floor(u);
        const point = (r: number) => {
          const ring = slit.rows[r]!;
          return mixPoint(ring[c]!, ring[c + 1]!, u - c);
        };
        let before = corner === 0 ? slit.end! : slit.start!;
        for (let row = mid - step * mid; row !== mid + step; row += step) {
          const after = point(row);
          const hit = lining(before, after);
          if (hit) {
            entries[k] = hit;
            break;
          }
          before = after;
        }
      }
    }
  }
  return { courses, entries };
}
