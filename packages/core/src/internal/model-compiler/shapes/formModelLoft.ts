import type {
  IAutoMovieModelShapeLoft,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IModelSolid } from "../IModelSolid";
import { createModelCell } from "./createModelCell";
import { sampleModelSection } from "./sampleModelSection";

/**
 * The convex cells of a loft: the hull of every two neighbouring sections, or
 * one hexahedron for each square of a wall.
 *
 * Solid sections follow `extrudeFromSlices` of OpenJSCAD `4375468d31`
 * (`operations/extrusions/extrudeFromSlices.js`), which joins slices of equal
 * point counts. The wall's numbering, sections first and then points, is that of
 * Gmsh's transfinite volumes (`src/mesh/meshGRegionTransfinite.cpp`,
 * `MeshTransfiniteVolume`).
 *
 * @throws {Error} If the sections differ in number or in points, or two
 *   neighbours bound no volume.
 */
export function formModelLoft(shape: IAutoMovieModelShapeLoft): IModelSolid[] {
  const outer: IAutoMovieVector3[][] = shape.outer.map(sampleModelSection);
  const inner: IAutoMovieVector3[][] | undefined =
    shape.inner?.map(sampleModelSection);
  const count: number = outer[0]?.length ?? 0;
  if (outer.length < 2) throw new Error("it has fewer than two sections");
  for (const sections of inner === undefined ? [outer] : [outer, inner])
    if (
      sections.length !== outer.length ||
      sections.some((section): boolean => section.length !== count)
    )
      throw new Error("its sections differ in number or in points");
  const solids: IModelSolid[] = [];
  for (let k: number = 0; k + 1 < outer.length; ++k) {
    if (inner === undefined) {
      solids.push(createModelCell(distinct([...outer[k]!, ...outer[k + 1]!])));
      continue;
    }
    for (let i: number = 0; i < (shape.closed === true ? count : count - 1); ++i) {
      const j: number = (i + 1) % count;
      solids.push(
        createModelCell(
          distinct(
            [outer[k]!, outer[k + 1]!, inner[k]!, inner[k + 1]!].flatMap(
              (section): IAutoMovieVector3[] => [section[i]!, section[j]!],
            ),
          ),
        ),
      );
    }
  }
  return solids;
}

/** The points without exact repeats, such as a section drawn to one point. */
function distinct(points: readonly IAutoMovieVector3[]): IAutoMovieVector3[] {
  return points.filter(
    (point: IAutoMovieVector3, i: number): boolean =>
      points.findIndex(
        (other: IAutoMovieVector3): boolean =>
          other.x === point.x && other.y === point.y && other.z === point.z,
      ) === i,
  );
}
