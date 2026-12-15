import { AutoMovieCoreCurve } from "@automovie/core";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanHeadTapeSource,
  IAutoMovieHumanHeadTapeStation,
} from "@automovie/interface";

import { humanHeadTapeStationCreate } from "../head-tape-station/humanHeadTapeStationCreate";
import { humanHeadTapeStationPartition } from "../head-tape-station/humanHeadTapeStationPartition";
import { humanHeadTapeSourcePath } from "./humanHeadTapeSourcePath";

/**
 * Integrate the actual source spans with the shared engine rule.
 */
export function humanHeadTapeSourceMeasure(
  reader: IAutoMovieHumanHeadTapeSource.IReader,
  plane: IAutoMovieHumanHeadTapeSource.IPlane,
  subdivisions: number = 1,
): IAutoMovieHumanHeadTapeSource.MeasureResult {
  const sites: number[] = humanHeadTapeStationPartition(reader, plane);

  const sources: IAutoMovieHumanHeadTapeStation.IOutput =
    humanHeadTapeStationCreate(reader, [plane.range.start, plane.range.end]);

  return AutoMovieCoreCurve.measureCurveLength64(
    sites
      .slice(1)
      .map(
        (
          high: number,
          index: number,
        ): Parameters<typeof AutoMovieCoreCurve.measureCurveLength64>[0][number] => ({
          domain: { start: sites[index]!, end: high },
          derivative: (phase: number): AutoMovieVector3Tuple =>
            humanHeadTapeSourcePath(reader, plane, phase, sources).derivative,
        }),
      ),
    subdivisions,
  );
}
