import { AutoMovieGeometryCurve } from "@automovie/geometry";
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
  symmetry: "none" | "sagittal" = "none",
  partitionCache?: Parameters<typeof humanHeadTapeStationPartition>[3],
): IAutoMovieHumanHeadTapeSource.MeasureResult {
  const sites: number[] = humanHeadTapeStationPartition(
    reader,
    plane,
    symmetry,
    partitionCache,
  );

  const sources: IAutoMovieHumanHeadTapeStation.IOutput =
    humanHeadTapeStationCreate(reader, [plane.range.start, plane.range.end]);

  // On a mirrored source the plane y = a + bx is reflection invariant.
  // The two half paths have equal speed at conjugate phases. Integrate each
  // original panel on one half for trials only. Publication measures both.
  const mirrored: boolean = symmetry === "sagittal";
  const measured: IAutoMovieHumanHeadTapeSource.MeasureResult = AutoMovieGeometryCurve.measureCurveLength64(
    sites
      .slice(1, mirrored ? sites.indexOf(Math.PI) + 1 : undefined)
      .map(
        (
          high: number,
          index: number,
        ): Parameters<typeof AutoMovieGeometryCurve.measureCurveLength64>[0][number] => ({
          domain: { start: sites[index]!, end: high },
          derivative: (phase: number): AutoMovieVector3Tuple =>
            humanHeadTapeSourcePath(reader, plane, phase, sources).derivative,
        }),
      ),
    subdivisions,
  );
  if (!mirrored) return measured;
  return {
    lengthMm: 2 * measured.lengthMm,
    differenceMm: 2 * measured.differenceMm,
  };
}
