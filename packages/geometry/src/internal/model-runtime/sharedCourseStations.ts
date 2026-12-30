import type { IAutoMovieTransform } from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations";
import { compose } from "../rigid-transforms/transform";
import type { ICoursePath } from "./ICoursePath";

/** Sample all links on one clock so the two frames at each pin agree between table rows. */
export function sharedCourseStations(
  path: ICoursePath,
  { frames, straight }: NonNullable<ICoursePath["chain"]>,
  count: number,
  link: number,
  metres: boolean,
  copyFrame: (copy: number) => IAutoMovieTransform,
  origin?: IAutoMovieTransform,
): readonly (readonly { steps: number; frame: IAutoMovieTransform }[])[] {
  const rows = Array.from({ length: count }, (_, i) => [{ steps: 0, frame: copyFrame(i) }]);
  const limit = path.length - (count - 1) * link;
  if (limit <= 0) return rows;
  // Start with the track's bends shifted by the straight-run offset of each pin.
  const marks = new Set<number>([limit]);
  for (const way of path.ways)
    for (let i = 0; i <= count; ++i) {
      const at = way + (0.5 - i) * link;
      if (at <= 0) break;
      if (at < limit) marks.add(at);
    }
  // Give each of the two ends half of the existing track seating allowance.
  const tolerance = Math.min(2.5e-7, link * 5e-5);
  let start = 0;
  let first = frames(0, count);
  for (const end of [...marks].sort((a, b) => a - b)) {
    const last = frames(end, count);
    sample(start, first, end, last, 0);
    start = end;
    first = last;
  }
  return rows;

  function sample(
    a: number, left: readonly IAutoMovieTransform[],
    b: number, right: readonly IAutoMovieTransform[], depth: number,
  ): void {
    const mid = a + (b - a) / 2;
    const middle = frames(mid, count);
    let error = 0;
    for (let i = 0; i < count; ++i) {
      if (b <= straight - (i + 0.5) * link) continue;
      const l = left[i]!;
      const r = right[i]!;
      const m = middle[i]!;
      const slide = hypotBinary64(
        (l.translation.x - m.translation.x + (r.translation.x - m.translation.x)) / 2,
        (l.translation.z - m.translation.z + (r.translation.z - m.translation.z)) / 2,
      );
      // A hinge interpolates the shorter arc. Its midpoint is the normalized
      // quaternion sum, and a half-link tip moves by link * sin(error / 2).
      const sign = l.rotation.y * r.rotation.y + l.rotation.w * r.rotation.w < 0 ? -1 : 1;
      const y = l.rotation.y + sign * r.rotation.y;
      const w = l.rotation.w + sign * r.rotation.w;
      const tip = link * Math.abs(m.rotation.y * w - m.rotation.w * y) / hypotBinary64(y, w);
      error = Math.max(error, slide + tip);
    }
    if (error > tolerance) {
      if (depth >= 52 || mid === a || mid === b)
        throw new RangeError("Linked travel has no continuous motion through this turn");
      // At constant curvature the chord error scales with the square of the
      // span. Reuse the midpoint, limit speculative splits on sharp changes,
      // and check every subinterval against the original tolerance.
      const parts = 2 * Math.min(64, Math.ceil(Math.sqrt(error / tolerance) / 2));
      let from = a;
      let startFrames = left;
      for (let j = 1; j <= parts; ++j) {
        const to = j === parts ? b : j * 2 === parts ? mid : a + (b - a) * (j / parts);
        if (to <= from) continue;
        const endFrames = to === b ? right : to === mid ? middle : frames(to, count);
        sample(from, startFrames, to, endFrames, depth + 1);
        from = to;
        startFrames = endFrames;
      }
      return;
    }
    const steps = metres ? b : b / link;
    for (let i = 0; i < count; ++i) {
      // Until its front pin reaches the first bend the link translates uniformly.
      if (b < limit && b < straight - (i + 0.5) * link) continue;
      const frame = right[i]!;
      rows[i]!.push({ steps, frame: origin ? compose(origin, frame) : frame });
    }
  }
}
