import {
  AutoMovieGeometryViewSection,
  AutoMovieGeometryViewSectionConic,
} from "@automovie/geometry";
import type {
  IAutoMovieLoftViewRead,
  IAutoMovieViewSection,
} from "@automovie/interface";

/** Native section admission retains all four parent quarter owners. */
export function humanHandParentReadSection(
  values: IAutoMovieLoftViewRead.IValues,
): IAutoMovieViewSection.ISection {
  const section: IAutoMovieViewSection.ISection =
    AutoMovieGeometryViewSection.bare(
      { extents: values.extents as Quarters },
      values.shoulders as Quarters,
    );
  const fault: string | null =
    AutoMovieGeometryViewSectionConic.geometryFault(section);
  if (fault !== null) throw new Error(fault);
  return section;
}

/**
 * Four original support/fullness values in material order.
 */
type Quarters = [number, number, number, number];
