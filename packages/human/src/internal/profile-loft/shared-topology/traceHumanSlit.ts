import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanSkinSketch } from "../IHumanSkinSketch";
import type { IHumanJoinSite, intersectHumanSkinStrip } from "../face/intersectHumanSkinStrip";
import { mixPoint } from "./mixPoint";

/**
 * Keep the closed contact at column three. The distance to the oral
 * lining varies across the parted roof and floor. Reserve one interval
 * before their first crossing for the turn into the vestibule.
 */
export function traceHumanSlit(
  slit: IHumanSkinSketch, count: number, lining: ReturnType<typeof intersectHumanSkinStrip>,
): IHumanJoinSite[][] {
  const mid: number = (slit.rows.length - 1) / 2;
  const n: number = slit.rows[0]!.length;
  const rear: number = n / 2;
  const contact: number = 3;
  const courses = Array.from({ length: rear - contact }, (): IHumanJoinSite[] => []);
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
        stop = i - 1 + hit.along;
        break;
      }
      previous = next;
    }
    for (let j = 0; j < courses.length; ++j) {
      const u = contact + (stop - contact) * j / courses.length;
      const i = Math.floor(u);
      const point = u === i ? read(i) : mixPoint(read(i), read(i + 1), u - i);
      courses[j]!.push({ point, station: row, share: corner ? 0.5 : column(u) / n });
    }
  }
  return courses;
}
