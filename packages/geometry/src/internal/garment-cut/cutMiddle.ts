import type { IAutoMovieVector2 } from "@automovie/interface";

import { cutLength } from "./cutLength";
import { hypotBinary64 } from "../binary64/binary64Operations";

/**
 * Find the middle of a line by arc length and its unit direction there. At a
 * corner the direction halves the turn.
 *
 * @param near Metres within which the middle is at a corner.
 */
export function cutMiddle(
  points: readonly IAutoMovieVector2[],
  near: number,
): { point: IAutoMovieVector2; along: IAutoMovieVector2 } {
  const chords: { from: IAutoMovieVector2; length: number; along: IAutoMovieVector2 }[] = [];
  for (let i: number = 1; i < points.length; ++i) {
    const from: IAutoMovieVector2 = points[i - 1]!;
    const to: IAutoMovieVector2 = points[i]!;
    const length: number = hypotBinary64(to.x - from.x, to.y - from.y);
    if (length > 0)
      chords.push({ from, length, along: { x: (to.x - from.x) / length, y: (to.y - from.y) / length } });
  }
  let rest: number = cutLength(points) / 2;
  let index: number = 0;
  while (index < chords.length - 1 && rest > chords[index]!.length + near)
    rest -= chords[index++]!.length;
  const { from, length, along } = chords[index]!;
  const next: (typeof chords)[number] | undefined = chords[index + 1];
  if (!next || rest < length - near)
    return { point: { x: from.x + along.x * rest, y: from.y + along.y * rest }, along };
  const x: number = along.x + next.along.x;
  const y: number = along.y + next.along.y;
  const size: number = hypotBinary64(x, y);
  return {
    point: next.from,
    along: size > 0 ? { x: x / size, y: y / size } : along,
  };
}
