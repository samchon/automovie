import { AutoMovieGeometryRigReadingOperations } from "@automovie/geometry";
import type {
  IAutoMovieRigCoordinate,
  IAutoMovieRigSymmetry,
} from "@automovie/interface";

import type { IMirror } from "./IMirror";
import type { IMirroredCoordinate } from "./IMirroredCoordinate";

/** Find the image of a coordinate of the mirrored body. An unknown one stays, and is reported where it is resolved. */
export function mirrorCoordinate(
  { layout, images, declared }: IMirror,
  { of, axis }: IAutoMovieRigCoordinate,
): IMirroredCoordinate {
  const own: IAutoMovieRigCoordinate = axis === undefined
    ? { of }
    : { of, axis };
  const parts: readonly number[] | null = AutoMovieGeometryRigReadingOperations.findRigCoordinates(
    layout,
    AutoMovieGeometryRigReadingOperations.openReport(),
    [],
    own,
  );
  if (parts === null) return { ...own, factor: 1, offset: 0 };
  const factors: readonly number[] = parts.map(
    (one: number): number => images.factors[one]!,
  );
  const factor: number | null = factors.every(
    (one: number): boolean => one === factors[0],
  )
    ? factors[0]!
    : null;
  const offset: number = parts.reduce(
    (sum: number, one: number): number => sum + images.offsets[one]!,
    0,
  );
  if (axis === undefined && layout.names.coordinates.get(of)?.kind === "share") {
    const image: IAutoMovieRigSymmetry.IPart | undefined = declared.parts.find((
      part,
    ): boolean =>
      part.from === of && (part.of === undefined || part.of === "coordinate"));
    return { of: image?.to ?? of, factor, offset };
  }
  const image = layout.coordinates[images.coordinates[parts[0]!]!]!;
  return {
    of: image.of,
    ...(image.axis === null ? {} : { axis: image.axis }),
    factor,
    offset,
  };
}
