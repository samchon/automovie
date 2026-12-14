import type {
  IAutoMovieBuiltBoundary,
  IAutoMovieBuiltBoundaryIndex,
  IAutoMovieBuiltEnvironment,
  IAutoMovieBuiltOpening,
  IAutoMoviePlanarPoint,
  IAutoMovieViolationAppendSink,
} from "@automovie/interface";

import { polygonsOverlap } from "../planar-outline/polygonsOverlap";
import { collectDeclaredIds } from "../validation-shared/collectDeclaredIds";
import { validateBuiltOpeningOperation } from "./validateBuiltOpeningOperation";
import { validateVoid } from "./validateVoid";

export function validateBuiltOpenings(
  environment: IAutoMovieBuiltEnvironment,
  root: string,
  boundaries: IAutoMovieBuiltBoundaryIndex,
  elementIds: ReadonlySet<string>,
  driven: Map<string, string>,
  collector: IAutoMovieViolationAppendSink.IPositiveTextItems,
): Map<number, IAutoMoviePlanarPoint[]> {
  collectDeclaredIds(
    environment.openings,
    `${root}.openings`,
    "opening",
    collector,
  );
  const declared: Map<string, IAutoMovieBuiltBoundary> = new Map();
  for (const boundary of environment.boundaries)
    if (!declared.has(boundary.id)) declared.set(boundary.id, boundary);
  const hulls: Map<number, IAutoMoviePlanarPoint[]> = new Map();
  environment.openings.forEach(
    (opening: IAutoMovieBuiltOpening, index: number): void => {
      const path: string = `${root}.openings[${index}]`;
      collector.nonEmpty(`${path}.kind`, opening.kind, "opening kind");
      if (!boundaries.ids.has(opening.boundary))
        collector.push(
          "type",
          `${path}.boundary`,
          `opening boundary "${opening.boundary}" does not resolve`,
          opening.boundary,
        );
      if (opening.fill !== null && !elementIds.has(opening.fill))
        collector.push(
          "type",
          `${path}.fill`,
          `opening fill element "${opening.fill}" does not resolve`,
          opening.fill,
        );
      const hull: IAutoMoviePlanarPoint[] | null = validateVoid(
        opening,
        path,
        declared.get(opening.boundary),
        boundaries.faces.get(opening.boundary),
        collector,
      );
      if (hull !== null) hulls.set(index, hull);
      validateBuiltOpeningOperation({
        opening,
        path,
        elements: environment.elements,
        elementIds,
        driven,
        collector,
      });
    },
  );
  // Position keys preserve distinct records even when their declared ids repeat.
  environment.openings.forEach(
    (opening: IAutoMovieBuiltOpening, index: number): void => {
      const hull: IAutoMoviePlanarPoint[] | undefined = hulls.get(index);
      if (hull === undefined) return;
      for (let other: number = 0; other < index; ++other) {
        const earlier: IAutoMovieBuiltOpening = environment.openings[other]!;
        const against: IAutoMoviePlanarPoint[] | undefined = hulls.get(other);
        if (
          against !== undefined &&
          earlier.boundary === opening.boundary &&
          polygonsOverlap(hull, against)
        )
          collector.push(
            "range",
            `${root}.openings[${index}].profile.outline`,
            `openings "${earlier.id}" and "${opening.id}" occupy the same part of boundary "${opening.boundary}"`,
            opening.profile!.outline,
          );
      }
    },
  );
  return hulls;
}
