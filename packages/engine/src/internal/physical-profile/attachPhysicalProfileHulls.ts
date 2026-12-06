import type {
  IAutoMoviePhysicalProfile,
  IAutoMoviePhysicalSegment,
  IAutoMoviePhysicalShape,
} from "@automovie/interface";

import { buildPhysicalHullFaces } from "../convex-hull/physical-hull/buildPhysicalHullFaces";

export function attachPhysicalProfileHulls(
  profile: IAutoMoviePhysicalProfile,
): IAutoMoviePhysicalProfile {
  /*
   * A profile whose hull shapes each carry their hull, built once here so that
   * every later query reads it.
   * @param profile A profile, possibly stored without its derived hulls.
   * @returns A copy whose hull shapes carry a hull, the others unchanged.
   */
  return {
    ...profile,
    segments: profile.segments.map(
      (segment: IAutoMoviePhysicalSegment): IAutoMoviePhysicalSegment => ({
        ...segment,
        shapes: segment.shapes.map(
          (shape: IAutoMoviePhysicalShape): IAutoMoviePhysicalShape =>
            shape.kind === "hull" && shape.hull === undefined
              ? {
                  ...shape,
                  hull: buildPhysicalHullFaces(shape.points),
                }
              : shape,
        ),
      }),
    ),
  };
}
