import type {
  IAutoMovieHalfSpacePlane,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareConvexHull2D as prepareConvexHull2DImplementation } from "../convex-hull/hullQueries/prepareConvexHull2D";
import { roundDrawingScalar } from "../drawing-rounding/roundDrawingScalar";
import { add as addVector3 } from "../vectors/vector3/add";
import { create as createVector3 } from "../vectors/vector3/create";
import { dot as dotVector3 } from "../vectors/vector3/dot";
import { length as lengthVector3 } from "../vectors/vector3/length";
import { normalize as normalizeVector3 } from "../vectors/vector3/normalize";
import { scale as scaleVector3 } from "../vectors/vector3/scale";
import type { IDrawingCellVolumeBasis } from "./IDrawingCellVolumeBasis";
import type { IUnitPlane } from "./IUnitPlane";
import { ON_PLANE_TOLERANCE } from "./ON_PLANE_TOLERANCE";
import { faceBasis } from "./faceBasis";
import { intersectPlanes } from "./intersectPlanes";

export function drawingCellVolume(
  planes: readonly IAutoMovieHalfSpacePlane[],
): number | null {
  // Normalized so a plane's offset is a true distance, and deduplicated
  // because a repeated half-space would stand a second cone on a face that
  // exists once and inflate the solid by that whole face.
  const unique: Map<string, IUnitPlane> = new Map();
  for (const plane of planes) {
    const unit: IUnitPlane = {
      normal: normalizeVector3(plane.normal),
      offset: plane.offset / lengthVector3(plane.normal),
    };
    unique.set(
      [unit.normal.x, unit.normal.y, unit.normal.z, unit.offset]
        .map(roundDrawingScalar)
        .join(","),
      unit,
    );
  }
  const scaled: IUnitPlane[] = [...unique.values()];
  const vertices: IAutoMovieVector3[] = [];
  const seen: Set<string> = new Set();
  for (let i: number = 0; i < scaled.length; ++i)
    for (let j: number = i + 1; j < scaled.length; ++j)
      for (let k: number = j + 1; k < scaled.length; ++k) {
        const corner: IAutoMovieVector3 | null = intersectPlanes(
          scaled[i]!,
          scaled[j]!,
          scaled[k]!,
        );
        if (corner === null) continue;
        if (
          scaled.some(
            (plane: IUnitPlane): boolean =>
              dotVector3(plane.normal, corner) - plane.offset >
              ON_PLANE_TOLERANCE,
          )
        )
          continue;
        const id: string = `${roundDrawingScalar(corner.x)},${roundDrawingScalar(corner.y)},${roundDrawingScalar(corner.z)}`;
        if (seen.has(id)) continue;
        seen.add(id);
        vertices.push(corner);
      }
  if (vertices.length < 4) return null;
  const center: IAutoMovieVector3 = scaleVector3(
    vertices.reduce(
      (sum: IAutoMovieVector3, vertex: IAutoMovieVector3): IAutoMovieVector3 =>
        addVector3(sum, vertex),
      createVector3(),
    ),
    1 / vertices.length,
  );
  let volume: number = 0;
  // The vector area of a closed surface is zero. An unbounded cell has faces
  // where it was cut and none where it runs off, so its vector area cannot
  // cancel, which catches the open cells a vertex count cannot.
  let closure: IAutoMovieVector3 = createVector3();
  let facing: number = 0;
  const hullOf: (points: readonly IAutoMovieVector3[]) => IAutoMovieVector3[] =
    prepareConvexHull2DImplementation();
  for (const plane of scaled) {
    const basis: IDrawingCellVolumeBasis = faceBasis(plane.normal);
    const flattened: IAutoMovieVector3[] = vertices
      .filter(
        (vertex: IAutoMovieVector3): boolean =>
          Math.abs(
            dotVector3(plane.normal, vertex) - plane.offset,
          ) <= ON_PLANE_TOLERANCE,
      )
      .map(
        (vertex: IAutoMovieVector3): IAutoMovieVector3 => ({
          x: dotVector3(vertex, basis.right),
          y: 0,
          z: dotVector3(vertex, basis.up),
        }),
      );
    // A redundant plane touching the solid at one vertex or along one edge
    // bounds no face, and neither does a plane whose vertices are collinear;
    // the hull collapses in both cases and the cone contributes nothing.
    const hull: IAutoMovieVector3[] = hullOf(flattened);
    if (hull.length < 3) continue;
    let doubled: number = 0;
    for (let index: number = 0; index < hull.length; ++index) {
      const current: IAutoMovieVector3 = hull[index]!;
      const next: IAutoMovieVector3 = hull[(index + 1) % hull.length]!;
      doubled += current.x * next.z - next.x * current.z;
    }
    const area: number = Math.abs(doubled) / 2;
    const height: number = Math.abs(
      dotVector3(plane.normal, center) - plane.offset,
    );
    volume += (area * height) / 3;
    closure = addVector3(
      closure,
      scaleVector3(plane.normal, area),
    );
    facing += area;
  }
  if (lengthVector3(closure) > facing * ON_PLANE_TOLERANCE) return null;
  return volume;
}
