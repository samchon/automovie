import type {
  IAutoMovieBuiltBoundary,
  IAutoMovieBuiltBoundaryIndex,
  IAutoMovieBuiltEnvironment,
  IAutoMovieBuiltOpening,
  IAutoMoviePlanarPoint,
  IAutoMovieViolationAppendSink,
} from "@automovie/interface";

import { polygonInteriorTriangles } from "../planar-outline/polygonInteriorTriangles";
import { polygonTrianglesOverlapInterior } from "../planar-outline/polygonTrianglesOverlapInterior";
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
  const triangulated: Map<number, [number, number][][]> = new Map();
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
      if (hull !== null) {
        hulls.set(index, hull);
        const triangles: ReturnType<typeof polygonInteriorTriangles> =
          polygonInteriorTriangles(hull);
        if (triangles !== null) triangulated.set(index, triangles);
      }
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
      const subject: [number, number][][] | undefined =
        triangulated.get(index);
      if (subject === undefined) return;
      for (let other: number = 0; other < index; ++other) {
        const earlier: IAutoMovieBuiltOpening = environment.openings[other]!;
        const against: [number, number][][] | undefined =
          triangulated.get(other);
        if (against === undefined || earlier.boundary !== opening.boundary) continue;
        const overlap: ReturnType<typeof polygonTrianglesOverlapInterior> =
          polygonTrianglesOverlapInterior(subject, against);
        if (!overlap.success) {
          for (const error of overlap.errors)
            collector.push(
              "range",
              `${root}.openings[${index}].profile.outline`,
              `cannot compare openings "${earlier.id}" and "${opening.id}". ${error.reason}`,
              opening.profile!.outline,
            );
        } else if (overlap.value)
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
