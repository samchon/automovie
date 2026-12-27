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
  for (const { second, changes } of jumps)
    for (const part of new Set(loose.map((block) => block.part)))
      add(part, Math.max(0, ...loose.filter((block) => block.part === part && block.link >= 0).flatMap((
        block,
      ) => (["left", "right"] as const).flatMap((
        side,
      ) => {
        if (!holdsAt(block.interval, second, side)) return [];
        const { least, most } = encloseLoose(block, { start: second, end: second }, [side, side]);
        return [longestImage({ points: boxCorners(least, most), radius: 0, disc: null, lever: 0, arm: 0 }, changes[block.link]!, 0)];
      }))));
  for (const before of loose) {
    const second: number = before.interval.end;
    if (second <= start || second >= end) continue;
    const after: IAutoMovieStagedLoose | undefined = loose.find(
      (block) => block.part === before.part && block.interval.start === second,
    );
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
