import type { IAutoMovieTransform } from "@automovie/interface";

import { AutoMovieGeometryTolerance } from "../../math/algebra/AutoMovieGeometryTolerance";
import { hypotBinary64 } from "../binary64/binary64Operations";
import { compose, identity, of } from "../rigid-transforms/transform";
import { inverse, multiply } from "../rotation/quaternion";
import type { ICoursePath } from "./ICoursePath";
import type { ICoursePin } from "./ICoursePin";
import { courseSeat } from "./courseSeat";
import { sharedCourseLinks } from "./sharedCourseLinks";

/**
 * Sample a chain of links on one clock, each link in the one before it.
 *
 * The first link gets its own frames. Every other one gets frames at its rear pin that only
 * turn, as they would stand if the link before it stayed at rest. A link that turns there about
 * the front pin of the one before it shares that pin at every travel and not at the rows alone.
 *
 * Between two rows each link turns evenly, so the pins stray from the track. The middle of
 * every interval is compared with the seated pins, and `chain.stray` bounds the whole interval.
 */
export function sharedCourseStations(
  path: ICoursePath,
  chain: NonNullable<ICoursePath["chain"]>,
  count: number,
  link: number,
  metres: boolean,
  copyFrame: (copy: number) => IAutoMovieTransform,
  origin?: IAutoMovieTransform,
): readonly (readonly { steps: number; frame: IAutoMovieTransform }[])[] {
  const { straight, pins, stray } = chain;
  const toPin: IAutoMovieTransform = of({ x: 0, y: 0, z: link / 2 }, identity().rotation);
  const rests: readonly IAutoMovieTransform[] = Array.from({ length: count }, (_, i) => i === 0
    ? copyFrame(0)
    : of(compose(copyFrame(i - 1), toPin).translation, copyFrame(i).rotation));
  const rows = rests.map((frame) => [{ steps: 0, frame }]);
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
  const tolerance = courseSeat(link) / 2;
  // What a link may miss of its place at any travel.
  const most = AutoMovieGeometryTolerance.POLICY.maxRelativePosition * link;
  let start = 0;
  let first = pins(0, count);
  for (const end of [...marks].sort((a, b) => a - b)) {
    const last = pins(end, count);
    sample(start, first, end, last, 0);
    start = end;
    first = last;
  }
  return rows;

  function sample(
    a: number, left: readonly ICoursePin[],
    b: number, right: readonly ICoursePin[], depth: number,
  ): void {
    const mid = a + (b - a) / 2;
    const middle = pins(mid, count);
    const error = missBetween(left, middle, right);
    if (error > tolerance || stray(b - a, left, right) > most) {
      if (depth >= 52 || mid === a || mid === b)
        throw new RangeError("Linked travel has no continuous motion through this turn");
      // At constant curvature the chord error scales with the square of the
      // span. Reuse the midpoint, limit speculative splits on sharp changes,
      // and check every subinterval against the original tolerance.
      const parts = 2 * Math.max(1, Math.min(64, Math.ceil(Math.sqrt(error / tolerance) / 2)));
      let from = a;
      let startPins = left;
      for (let j = 1; j <= parts; ++j) {
        const to = j === parts ? b : j * 2 === parts ? mid : a + (b - a) * (j / parts);
        if (to <= from) continue;
        const endPins = to === b ? right : to === mid ? middle : pins(to, count);
        sample(from, startPins, to, endPins, depth + 1);
        from = to;
        startPins = endPins;
      }
      return;
    }
    const steps = metres ? b : b / link;
    const frames = sharedCourseLinks(right);
    for (let i = 0; i < count; ++i) {
      // Until its front pin reaches the first bend the link translates uniformly.
      if (b < limit && b < straight - (i + 0.5) * link) continue;
      const own = frames[i]!;
      rows[i]!.push({
        steps,
        frame: i === 0
          ? origin ? compose(origin, own) : own
          : of(rests[i]!.translation, multiply(
              copyFrame(i - 1).rotation,
              multiply(inverse(frames[i - 1]!.rotation), own.rotation),
            )),
      });
    }
  }

  /** The greatest distance of a pin from its seat halfway between two rows. */
  function missBetween(
    left: readonly ICoursePin[], middle: readonly ICoursePin[], right: readonly ICoursePin[],
  ): number {
    // The first link stands at the mean of its middles and heads halfway between its headings.
    let x = (left[0]!.x - middle[0]!.x + (left[1]!.x - middle[0]!.x) +
      (right[0]!.x - middle[0]!.x) + (right[1]!.x - middle[0]!.x)) / 4;
    let z = (left[0]!.z - middle[0]!.z + (left[1]!.z - middle[0]!.z) +
      (right[0]!.z - middle[0]!.z) + (right[1]!.z - middle[0]!.z)) / 4;
    let error = 0;
    for (let i = 0; i < count; ++i) {
      const dx = left[i + 1]!.x - left[i]!.x + (right[i + 1]!.x - right[i]!.x);
      const dz = left[i + 1]!.z - left[i]!.z + (right[i + 1]!.z - right[i]!.z);
      const size = hypotBinary64(dx, dz);
      // Two opposite headings have no shorter turn between them.
      if (size === 0) return Infinity;
      const [ux, uz] = [link * dx / size, link * dz / size];
      if (i === 0) {
        x -= ux / 2;
        z -= uz / 2;
        error = hypotBinary64(x, z);
      }
      // Each front pin follows from the rear one, whose own miss it takes along.
      x += ux - (middle[i + 1]!.x - middle[i]!.x);
      z += uz - (middle[i + 1]!.z - middle[i]!.z);
      error = Math.max(error, hypotBinary64(x, z));
    }
    return error;
  }
}
