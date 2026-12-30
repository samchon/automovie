import type {
  IAutoMovieModelShapeTube,
  IAutoMovieVector2,
} from "@automovie/interface";

import {
  atan2Binary64,
  cosBinary64,
  hypotBinary64,
  sinBinary64,
} from "../binary64/binary64Operations";
import { MAX_TUBE_ROWS } from "./MAX_TUBE_ROWS";
import { expandTubeIntervals } from "./expandTubeIntervals";
import { roundSegments } from "./roundSegments";

/**
 * The stations of a tube after its rounded outer edges are cut into rows.
 *
 * The arc of radius `r` that touches both faces of an edge leaves each of them
 * `r / tan(corner / 2)` from the edge. The half angle's tangent comes from the
 * cross and dot products of the faces' directions, so a square edge leaves
 * exactly `r`.
 */
export function roundTube(
  source: readonly IAutoMovieModelShapeTube.IStation[],
): readonly Station[] {
  const stations = expandTubeIntervals(source);
  if (!stations.some(({ round }) => round)) return stations;
  const last: number = stations.length - 1;
  const outer = (i: number): IAutoMovieVector2 => ({
    x: stations[i]!.outer,
    y: stations[i]!.y,
  });
  // The flat ends run from the outer edge to the inner one.
  const end = (i: number): IAutoMovieVector2 => ({
    x: stations[i]!.inner ?? 0,
    y: stations[i]!.y,
  });
  const corners = stations.map(({ round }, i) => {
    if (!round) return null;
    if (
      round.radius <= 0 ||
      (round.segments !== undefined &&
        (!Number.isSafeInteger(round.segments) || round.segments < 1))
    )
      throw new RangeError("A rounded edge needs a positive radius and at least one row");
    if (round.segments !== undefined && round.segments > MAX_TUBE_ROWS)
      throw new RangeError("Tube station resolution exceeds capacity");
    const at: IAutoMovieVector2 = outer(i);
    const back: IAutoMovieVector2 = toward(at, i === 0 ? end(0) : outer(i - 1));
    const on: IAutoMovieVector2 = toward(at, i === last ? end(last) : outer(i + 1));
    const sine: number = Math.abs(back.x * on.y - back.y * on.x);
    const cosine: number = back.x * on.x + back.y * on.y;
    if (!sine)
      throw new RangeError("A rounded edge needs two faces that meet at an angle");
    return { at, back, on, sine, cosine, reach: round.radius * (1 + cosine) / sine, round };
  });
  for (let i: number = 0; i <= last + 1; ++i) {
    const a: IAutoMovieVector2 = i === 0 ? end(0) : outer(i - 1);
    const b: IAutoMovieVector2 = i > last ? end(last) : outer(i);
    if (
      (corners[i -
      1]?.reach ??
      0) + (corners[i]?.reach ??
      0) >
      hypotBinary64(b.x - a.x, b.y - a.y)
    )
      throw new RangeError("A rounded edge exceeds a face beside it");
  }
  const counts: number[] = corners.map((corner): number => {
    if (!corner) return 1;
    const turn: number = atan2Binary64(corner.sine, -corner.cosine);
    const count: number =
      corner.round.segments ??
      roundSegments(corner.round.radius, turn * (180 / Math.PI));
    if (!Number.isSafeInteger(count) || count < 1 || count > MAX_TUBE_ROWS)
      throw new RangeError("Tube station resolution exceeds capacity");
    return count;
  });
  let totalRows: number = 0;
  for (let i: number = 0; i < corners.length; ++i) {
    totalRows += corners[i] ? counts[i]! + 1 : 1;
    if (totalRows > MAX_TUBE_ROWS)
      throw new RangeError("Tube station resolution exceeds capacity");
  }
  const result: Station[] = [];
  for (const [i, corner] of corners.entries()) {
    if (!corner) {
      push(stations[i]!.outer, stations[i]!.y, i);
      continue;
    }
    const { at, back, on, sine, cosine, reach, round } = corner;
    // The arc turns through the supplement of the edge's angle. Its centre lies
    // one radius off the first face, on the second face's side.
    const turn: number = atan2Binary64(sine, -cosine);
    const start: IAutoMovieVector2 = {
      x: at.x + reach * back.x,
      y: at.y + reach * back.y,
    };
    const off: IAutoMovieVector2 = {
      x: (on.x - cosine * back.x) / sine,
      y: (on.y - cosine * back.y) / sine,
    };
    push(start.x, start.y, i);
    const count: number = counts[i]!;
    for (let k: number = 1; k < count; ++k) {
      const angle: number = turn * k / count;
      const along: number = -round.radius * sinBinary64(angle);
      const rise: number = round.radius * (1 - cosBinary64(angle));
      push(
        start.x + along * back.x + rise * off.x,
        start.y + along * back.y + rise * off.y,
        i,
      );
    }
    push(at.x + reach * on.x, at.y + reach * on.y, i);
  }
  return result;

  function push(x: number, y: number, i: number): void {
    const previous: Station | undefined = result[result.length - 1];
    // Two arcs that fill a face meet in one point.
    if (previous?.y === y && previous.outer === x) return;
    result.push({ y, outer: x, inner: inner(y, i) });
  }

  function inner(y: number, i: number): number {
    const at: IAutoMovieModelShapeTube.IStation = stations[i]!;
    const other: IAutoMovieModelShapeTube.IStation | undefined = y < at.y
      ? stations[i - 1]
      : stations[i + 1];
    const own: number = at.inner ?? 0;
    if (y === at.y || !other) return own;
    return own + ((other.inner ?? 0) - own) * ((y - at.y) / (other.y - at.y));
  }
}

type Station = Omit<IAutoMovieModelShapeTube.IStation, "round" | "ellipse">;

function toward(
  from: IAutoMovieVector2,
  to: IAutoMovieVector2,
): IAutoMovieVector2 {
  const length: number = hypotBinary64(to.x - from.x, to.y - from.y);
  if (!length)
    throw new RangeError("A rounded edge needs a face on both sides");
  return { x: (to.x - from.x) / length, y: (to.y - from.y) / length };
}
