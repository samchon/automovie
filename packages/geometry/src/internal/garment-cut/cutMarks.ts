import type {
  IAutoMovieGarmentPanel,
  IAutoMovieVector2,
} from "@automovie/interface";

import { placeInRing } from "../planar-outline/placeInRing";
import { cutCross } from "./cutCross";
import { cutLength } from "./cutLength";
import { cutNearest } from "./cutNearest";
import { cutTouch } from "./cutTouch";
import { hypotBinary64 } from "../binary64/binary64Operations";

/**
 * Find where a line drawn on a panel meets its stitch loop, as shares of each
 * run's length. Each place becomes a station before the seams are matched, so
 * the run on the other side of a seam receives it too.
 *
 * An end drawn on a curved run lies off the run's sampled chords by up to the
 * run's sag. Such an end moves onto the loop.
 */
export function cutMarks(
  owner: string,
  points: readonly IAutoMovieVector2[],
  panel: IAutoMovieGarmentPanel,
  near: number,
): { points: IAutoMovieVector2[]; marks: Map<string, number[]> } {
  const marks: Map<string, number[]> = new Map();
  const line: IAutoMovieVector2[] = [...points];
  for (const end of [0, line.length - 1]) {
    const touch = cutTouch(panel, points[end]!, near);
    if (!touch) continue;
    const { run, share, place } = touch;
    line[end] = place;
    mark(
      run,
      share,
      cutLength(panel.edges.find((edge) => edge.id === run)!.points),
    );
  }
  const loop: IAutoMovieVector2[] = panel.edges.flatMap((edge) =>
    edge.points.slice(1),
  );
  for (const edge of panel.edges) {
    const length: number = cutLength(edge.points);
    let distance: number = 0;
    for (let i: number = 1; i < edge.points.length; ++i) {
      const a: IAutoMovieVector2 = edge.points[i - 1]!;
      const b: IAutoMovieVector2 = edge.points[i]!;
      const chord: number = hypotBinary64(b.x - a.x, b.y - a.y);
      for (const t of cutCross(a, b, [line], near))
        mark(edge.id, (distance + chord * t) / length, length);
      distance += chord;
    }
  }
  const closed: IAutoMovieVector2[] = [...loop, loop[0]!];
  for (let i: number = 1; i < line.length; ++i) {
    const a: IAutoMovieVector2 = line[i - 1]!;
    const b: IAutoMovieVector2 = line[i]!;
    const stops: number[] = [0, ...cutCross(a, b, [closed], near), 1];
    for (let j: number = 1; j < stops.length; ++j) {
      if (
        (stops[j]! -
        stops[j -
        1]!) * hypotBinary64(b.x - a.x, b.y - a.y) <=
        2 * near
      )
        continue;
      const t: number = (stops[j - 1]! + stops[j]!) / 2;
      const middle: IAutoMovieVector2 = {
        x: a.x + (b.x - a.x) * t,
        y: a.y + (b.y - a.y) * t,
      };
      if (
        placeInRing(middle, loop) < 0 &&
        cutNearest(panel, middle, near).gap > 2 * near
      )
        throw new RangeError(`${owner} leaves piece ${panel.id}`);
    }
  }
  return { points: line, marks };

  function mark(run: string, share: number, length: number): void {
    if (share === 0 || share === 1) return;
    for (const dart of panel.darts ?? [])
      if (
        dart.edge === run &&
        (share -
        dart.from) * length > 2 * near &&
        (dart.to -
        share) * length > 2 * near
      )
        throw new RangeError(`${owner} meets ${panel.id}.${run} inside a dart's mouth`);
    const known: number[] | undefined = marks.get(run);
    if (known) known.push(share);
    else marks.set(run, [share]);
  }
}
