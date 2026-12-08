import {
  AutoMovieEngineKeyframeSearch,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IWireFlightRoute } from "../wire-flight-route/IWireFlightRoute";
import {
  WIRE_FLIGHT_ROUTE_SAMPLES,
} from "../wire-flight-route/WIRE_FLIGHT_ROUTE_SAMPLES";
import type { IPiece } from "./IPiece";
import { preparePolyline } from "./preparePolyline";
import { prepareSegment } from "./prepareSegment";
import { reflect } from "./reflect";

export function prepareCurve(
  points: readonly IAutoMovieVector3[],
): IWireFlightRoute {
  // A repeated point adds no segment; every authored point is still passed, at
  // its first copy's place.
  const distinct: IAutoMovieVector3[] = [points[0]!];
  const places: number[] = [0];
  for (let k: number = 1; k < points.length; ++k) {
    if (AutoMovieEngineVector3.distance(points[k]!, distinct.at(-1)!) > 0)
      distinct.push(points[k]!);
    places.push(distinct.length - 1);
  }
  if (distinct.length < 3) {
    const line: IWireFlightRoute = preparePolyline(distinct);
    return {
      ...line,
      lengths: places.map((place: number): number => line.lengths[place]!),
    };
  }
  // Reflected end points give the end segments a tangent along their chord.
  const n: number = distinct.length;
  const padded: IAutoMovieVector3[] = [
    reflect(distinct[0]!, distinct[1]!),
    ...distinct,
    reflect(distinct[n - 1]!, distinct[n - 2]!),
  ];
  // The pieces between samples and each segment's end by arc length.
  const pieces: IPiece[] = [];
  const ends: number[] = [0];
  let distance: number = 0;
  let previous: IAutoMovieVector3 = distinct[0]!;
  for (let segment: number = 0; segment < n - 1; ++segment) {
    const point: (u: number) => IAutoMovieVector3 = prepareSegment(
      padded[segment]!,
      padded[segment + 1]!,
      padded[segment + 2]!,
      padded[segment + 3]!,
    );
    for (let i: number = 1; i <= WIRE_FLIGHT_ROUTE_SAMPLES; ++i) {
      const from: number = (i - 1) / WIRE_FLIGHT_ROUTE_SAMPLES;
      const u: number = i / WIRE_FLIGHT_ROUTE_SAMPLES;
      const next: IAutoMovieVector3 = point(u);
      const end: number =
        distance + AutoMovieEngineVector3.distance(previous, next);
      pieces.push({
        point,
        start: distance,
        span: end - distance,
        from,
        rise: u - from,
      });
      distance = end;
      previous = next;
    }
    ends.push(distance);
  }
  // The last key is only the last piece's end.
  const locate: (distance: number) => number =
    AutoMovieEngineKeyframeSearch.prepareSegment(
      pieces.length + 1,
      (index: number): number => pieces[index]!.start,
      "previous",
    );
  return {
    lengths: places.map((place: number): number => ends[place]!),
    total: distance,
    at(distance: number): IAutoMovieVector3 {
      const { point, start, span, from, rise }: IPiece =
        pieces[locate(distance)]!;
      const ratio: number =
        span > 0 ? Math.min(1, Math.max(0, (distance - start) / span)) : 0;
      return point(from + rise * ratio);
    },
  };
}
