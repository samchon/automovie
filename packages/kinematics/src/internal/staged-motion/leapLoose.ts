import type {
  AutoMovieCompilerSide,
  IAutoMovieMotionInterval,
  IAutoMovieStagedLoose,
} from "@automovie/interface";

import type { IMotionJump } from "./IMotionJump";
import { boxCorners } from "./boxCorners";
import { encloseLoose } from "./encloseLoose";
import { holdsAt } from "./holdsAt";
import { locateLooseStep } from "./locateLooseStep";
import { longestImage } from "./longestImage";
import { writeLoosePiece } from "./writeLoosePiece";

/**
 * Bound what all jumps inside an interval together change the velocity of a point of a
 * loose part.
 *
 * A part in the axes of a link jumps with the link. From one block to the next its own
 * velocity may jump. Where both have other axes or other points, a point is as fast as the
 * parts are before and after.
 *
 * @param speed Greatest speed of any point of these parts in the interval.
 */
export function leapLoose(
  loose: readonly IAutoMovieStagedLoose[],
  jumps: readonly IMotionJump[],
  { start, end }: IAutoMovieMotionInterval,
  speed: number,
): number {
  const leaps: Map<number, number> = new Map();
  const add = (part: number, leap: number): void => void leaps.set(
    part,
    (leaps.get(part) ?? 0) + leap,
  );
  const starts = new Map<number, Map<number, IAutoMovieStagedLoose>>();
  const linked: IAutoMovieStagedLoose[] = [];
  for (const block of loose) {
    const { part, interval, link } = block;
    let byTime = starts.get(part);
    if (!byTime) starts.set(part, (byTime = new Map()));
    if (!byTime.has(interval.start)) byTime.set(interval.start, block);
    if (link >= 0 && jumps.length) linked.push(block);
  }
  if (linked.length) {
    // Keep both blocks at a shared endpoint. A part takes the larger
    // change from its two sides once, in the original order of jumps.
    linked.sort((a, b) => a.interval.start - b.interval.start);
    const active = new Set<IAutoMovieStagedLoose>();
    let next = 0;
    let previous = -Infinity;
    for (const { second, changes } of jumps) {
      if (second < previous) {
        active.clear();
        next = 0;
      }
      previous = second;
      while (next < linked.length && linked[next]!.interval.start <= second)
        active.add(linked[next++]!);
      const greatest = new Map<number, number>();
      for (const block of active) {
        if (block.interval.end < second) {
          active.delete(block);
          continue;
        }
        for (const side of ["left", "right"] as const) {
          if (!holdsAt(block.interval, second, side)) continue;
          const { least, most } = encloseLoose(block, { start: second, end: second }, [side, side]);
          const leap = longestImage({ points: boxCorners(least, most), radius: 0, disc: null, lever: 0, arm: 0 }, changes[block.link]!, 0);
          greatest.set(block.part, Math.max(greatest.get(block.part) ?? 0, leap));
        }
      }
      for (const [part, leap] of greatest) add(part, leap);
    }
  }
  for (const before of loose) {
    const second: number = before.interval.end;
    if (second <= start || second >= end) continue;
    const after = starts.get(before.part)!.get(second);
    if (!after) continue;
    if (after.link !== before.link || after.points !== before.points) {
      add(before.part, 2 * speed);
      continue;
    }
    let most: number = 0;
    for (let point: number = 0; point < before.points; ++point) {
      const [from, to] = [
        velocityOf(before, point, second, "left"),
        velocityOf(after, point, second, "right"),
      ];
      const x = to[0] - from[0];
      const y = to[1] - from[1];
      const z = to[2] - from[2];
      most = Math.max(most, x * x + y * y + z * z);
    }
    add(before.part, Math.sqrt(most));
  }
  return Math.max(0, ...leaps.values());
}

/** The velocity of a point in the axes of its block, as seen from one side. */
function velocityOf(
  block: IAutoMovieStagedLoose,
  point: number,
  second: number,
  side: AutoMovieCompilerSide,
): readonly [x: number, y: number, z: number] {
  const at: number = locateLooseStep(block, second, side);
  const time: number = Math.min(
    Math.max(0, second - block.interval.start - at * block.step),
    block.step,
  );
  const piece: Float64Array = new Float64Array(12);
  writeLoosePiece(block, at, point, piece);
  const rate = (axis: number): number => piece[4 * axis +
    1]! +
    time * (2 * piece[4 * axis +
    2]! +
    3 * time * piece[4 * axis +
    3]!);
  return [rate(0), rate(1), rate(2)];
}
