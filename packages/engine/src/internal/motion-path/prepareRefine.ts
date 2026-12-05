import type { IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieEngineFilmTolerance } from "../../constants/AutoMovieEngineFilmTolerance";
import { preparePointSegmentExceeds } from "../segment-geometry/pointSegmentParameter/index";

import type { IStop } from "./IStop";

export function prepareRefine(
  stopAt: (distance: number) => IStop,
): (from: IStop, to: IStop) => IStop[] {
  const refine = (from: IStop, to: IStop): IStop[] => {
    const middle: IStop = stopAt((from.distance + to.distance) / 2);
    const offChord: (point: IAutoMovieVector3) => boolean =
      preparePointSegmentExceeds(
        from.point,
        to.point,
        AutoMovieEngineFilmTolerance.REFINEMENT,
      );
    const span: number = to.distance - from.distance;
    const off: boolean =
      offChord(middle.point) ||
      offChord(stopAt(from.distance + 0.25 * span).point) ||
      offChord(stopAt(from.distance + 0.75 * span).point);
    return off
      ? [...refine(from, middle), ...refine(middle, to)]
      : [middle, to];
  };
  return refine;
}
