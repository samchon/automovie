import { AutoMovieEngineCurve } from "@automovie/engine";
import type { AutoMovieVector3Tuple, IAutoMovieHumanHeadTapeSource, IAutoMovieHumanHeadTapeStation } from "@automovie/interface";
import { AutoMovieHumanHeadTapeStation } from "../../../generation/AutoMovieHumanHeadTapeStation";

import { path } from "./path";

export function measure(
  reader: IAutoMovieHumanHeadTapeSource.IReader,
  plane: IAutoMovieHumanHeadTapeSource.IPlane,
  subdivisions: number = 1,
): IAutoMovieHumanHeadTapeSource.MeasureResult {
  const sites: number[] = AutoMovieHumanHeadTapeStation.partition(
    reader,
    plane,
  );

  const sources: IAutoMovieHumanHeadTapeStation.IOutput =
    AutoMovieHumanHeadTapeStation.create(reader, [
      plane.range.start,
      plane.range.end,
    ]);

  return AutoMovieEngineCurve.measureCurveLength64(
    sites
      .slice(1)
      .map(
        (
          high: number,
          index: number,
        ): Parameters<typeof AutoMovieEngineCurve.measureCurveLength64>[0][number] => ({
          domain: { start: sites[index]!, end: high },
          derivative: (phase: number): AutoMovieVector3Tuple =>
            path(reader, plane, phase, sources).derivative,
        }),
      ),
    subdivisions,
  );
}
