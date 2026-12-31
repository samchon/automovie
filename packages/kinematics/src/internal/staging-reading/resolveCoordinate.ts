import { AutoMovieGeometryRigReadingOperations } from "@automovie/geometry";
import type {
  IAutoMovieCoordinateReference,
  IAutoMovieResolvedCoordinateUse,
  IAutoMovieResolvedRig,
} from "@automovie/interface";

import type { IReading } from "./IReading";
import { bodyLayout } from "./bodyLayout";
import { findBody } from "./findBody";

/** Find the coordinate of a body, or all parts of a share. `null` with the fault in the report. */
export function resolveCoordinate(
  reading: IReading,
  segments: AutoMovieGeometryRigReadingOperations.ReadingPath,
  { body: id, of, axis }: IAutoMovieCoordinateReference,
): IAutoMovieResolvedCoordinateUse | null {
  const body: number = findBody(
    reading.report,
    reading.bodies,
    [...segments, "body"],
    id,
  );
  const layout: AutoMovieGeometryRigReadingOperations.IRigLayout | null = body < 0
    ? null
    : bodyLayout(reading, body);
  if (layout === null) return null;
  const found = layout.names.coordinates.get(of);
  if (found?.kind === "share" && axis === undefined) {
    const { coordinates, shares }: IAutoMovieResolvedRig.IShare = reading.rigs[body]!.shares[found.index]!;
    return { body, coordinates, shares };
  }
  const coordinates: readonly number[] | null = AutoMovieGeometryRigReadingOperations.findRigCoordinates(
    layout,
    reading.report,
    segments,
    axis === undefined ? { of } : { of, axis },
  );
  return coordinates === null
    ? null
    : {
        body,
        coordinates: Int32Array.from(coordinates),
        shares: Float64Array.of(1),
      };
}
