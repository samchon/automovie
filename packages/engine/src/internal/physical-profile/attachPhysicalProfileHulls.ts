import type {
  IAutoMoviePhysicalHullFaces,
  IAutoMoviePhysicalProfile,
  IAutoMoviePhysicalSegment,
  IAutoMoviePhysicalShape,
} from "@automovie/interface";

import { buildPhysicalHullFaces } from "../convex-hull/physical-hull/buildPhysicalHullFaces";

export function attachPhysicalProfileHulls(
  profile: IAutoMoviePhysicalProfile,
): IAutoMoviePhysicalProfile {
  /*
   * A profile whose hull shapes each carry their hull, derived once per shape
   * instance on first read so callers that query a subset of segments never
   * build unused hulls while repeated queries on the same shape reuse it.
   * @param profile A profile, possibly stored without its derived hulls.
   * @returns A copy whose hull shapes carry a hull, the others unchanged.
   */
  return {
    ...profile,
    segments: profile.segments.map(
      (segment: IAutoMoviePhysicalSegment): IAutoMoviePhysicalSegment => ({
        ...segment,
        shapes: segment.shapes.map(
          (shape: IAutoMoviePhysicalShape): IAutoMoviePhysicalShape => {
            if (shape.kind !== "hull") return shape;
            const desc: PropertyDescriptor | undefined =
              Object.getOwnPropertyDescriptor(shape, "hull");
            if (
              desc !== undefined &&
              (desc.get !== undefined || desc.value !== undefined)
            )
              return shape;
            const copy: IAutoMoviePhysicalShape = { ...shape };
            Object.defineProperty(copy, "hull", {
              enumerable: true,
              configurable: true,
              get(): IAutoMoviePhysicalHullFaces.IHull {
                const built: IAutoMoviePhysicalHullFaces.IHull =
                  buildPhysicalHullFaces(copy.points);
                Object.defineProperty(copy, "hull", {
                  value: built,
                  enumerable: true,
                  writable: true,
                  configurable: true,
                });
                return built;
              },
              set(value: IAutoMoviePhysicalHullFaces.IHull | undefined): void {
                Object.defineProperty(copy, "hull", {
                  value,
                  enumerable: true,
                  writable: true,
                  configurable: true,
                });
              },
            });
            return copy;
          },
        ),
      }),
    ),
  };
}
