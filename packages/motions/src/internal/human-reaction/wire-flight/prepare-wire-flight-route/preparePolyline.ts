import {
  AutoMovieEngineKeyframeSearch,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IWireFlightRoute } from "../wire-flight-route/IWireFlightRoute";
import type { IPolylineSegment } from "./IPolylineSegment";

export function preparePolyline(
  points: readonly IAutoMovieVector3[],
): IWireFlightRoute {
  const lengths: number[] = [0];
  for (let k: number = 1; k < points.length; ++k)
    lengths.push(
      lengths[k - 1]! +
        AutoMovieEngineVector3.distance(points[k - 1]!, points[k]!),
    );
  const locate: (distance: number) => number =
    AutoMovieEngineKeyframeSearch.prepareSegment(
      lengths.length,
      (index: number): number => lengths[index]!,
      "previous",
    );
  const segments: readonly IPolylineSegment[] = points.slice(0, -1).map(
    (point: IAutoMovieVector3, k: number): IPolylineSegment => ({
      start: lengths[k]!,
      span: lengths[k + 1]! - lengths[k]!,
      read: AutoMovieEngineVector3.prepareLerp(point, points[k + 1]!),
    }),
  );
  return {
    lengths,
    total: lengths.at(-1)!,
    at(distance: number): IAutoMovieVector3 {
      const { start, span, read }: IPolylineSegment = segments[locate(distance)]!;
      return read(span > 0 ? (distance - start) / span : 0);
    },
  };
}
