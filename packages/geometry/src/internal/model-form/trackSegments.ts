import type {
  IAutoMovieVector2,
  IAutoMovieVector3,
} from "@automovie/interface";

import { acosBinary64 } from "../binary64/binary64Operations";
import { DRAWN_DEVIATION } from "../drawn-deviation/DRAWN_DEVIATION";
import { preparePoint } from "../rigid-transforms/rigidTransform/preparePoint";
import { rotateVector } from "../rotation/quaternion";
import type { ISpatialPathTable } from "../spatial-path/ISpatialPathTable";
import { spatialFrame } from "../spatial-path/spatialFrame";
import { addScaled, distance, dot, scale } from "../vectors/vector3";

/**
 * Choose equal lengths for the requested span or the entire path so no corner of the
 * section leaves the straight line between two frames by more than the film's
 * position refinement.
 *
 * The error falls with the square of the count, so each trial measures it and
 * names the next count. Three places in every length are measured, because a
 * length that bends both ways has its middle on the line. A corner between two spans
 * belongs to neither of them, so each is read to its own end.
 */
export function trackSegments(
  track: ISpatialPathTable,
  section: readonly IAutoMovieVector2[],
  span?: number,
): number {
  const first: number = span ?? 0;
  const limit: number = span === undefined ? track.ends.length : span + 1;
  let count: number = 1;
  for (;;) {
    let factor: number = 0;
    let start: number = first === 0 ? 0 : track.ends[first - 1]!;
    for (let piece: number = first; piece < limit; ++piece) {
      const end: number = track.ends[piece]!;
      let before = read(start, false);
      for (let i: number = 1; i <= count; ++i) {
        const from: number = start + (end - start) * ((i - 1) / count);
        const to: number = i === count
          ? end
          : start + (end - start) * (i / count);
        const after = read(to, true);
        factor =
          Math.max(factor, acosBinary64(Math.min(1, dot(before.along, after.along))) * (180 / Math.PI) / TURN);
        for (const share of [0.25, 0.5, 0.75])
          for (
            const [j, point] of
            read(from + (to - from) * share, false).corners.entries()
          ) {
            const line: IAutoMovieVector3 = addScaled(
              scale(before.corners[j]!, 1 - share),
              after.corners[j]!,
              share,
            );
            factor =
              Math.max(factor, Math.sqrt(distance(point, line) / DRAWN_DEVIATION));
          }
        before = after;
      }
      start = end;
    }
    if (factor <= 1) return count;
    count = Math.max(count + 1, Math.floor(count * factor));
  }

  function read(
    at: number,
    coming: boolean,
  ): { readonly along: IAutoMovieVector3; readonly corners: readonly IAutoMovieVector3[] } {
    const frame = spatialFrame(track, at, coming);
    const locate = preparePoint(frame);
    return {
      along: rotateVector(frame.rotation, { x: 0, y: 0, z: 1 }),
      corners: section.map(({ x, y }: IAutoMovieVector2): IAutoMovieVector3 =>
        locate({ x, y, z: 0 }),
      ),
    };
  }
}

/** Most degrees from one straight length to the next, as `roundSegments` takes it. */
const TURN: number = 20;
