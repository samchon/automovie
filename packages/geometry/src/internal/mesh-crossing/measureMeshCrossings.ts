import type {
  IAutoMovieMesh,
  IAutoMovieMeshCrossing,
  IAutoMovieMeshCrossingOptions,
  IAutoMovieMeshQueryHierarchy,
} from "@automovie/interface";

import { collectSpatialQueryCandidates } from "../mesh-query-hierarchy/collectSpatialQueryCandidates";
import type { IMeshCrossingSnapshot } from "./IMeshCrossingSnapshot";
import type { IMeshCrossingTriangle } from "./IMeshCrossingTriangle";
import { coplanarTrianglesOverlap } from "./coplanarTrianglesOverlap";
import { indexMeshCrossingTriangles } from "./indexMeshCrossingTriangles";
import { placedCoordinateRounding } from "./placedCoordinateRounding";
import { spanMeshCrossingPlane } from "./spanMeshCrossingPlane";
import { trianglesPierce } from "./trianglesPierce";

/**
 * Walk the same candidates and predicates for a full census or one witness.
 *
 * @param cell Grid step ordering the candidates of each triangle. Omit it only
 *   with `stopAtFirst` and no point classifier, where the order changes neither
 *   the existence of a witness nor any call.
 */
export function measureMeshCrossings(
  hierarchy:
    | IAutoMovieMeshQueryHierarchy<IMeshCrossingTriangle>
    | undefined,
  cell: number | undefined,
  first: IAutoMovieMesh | undefined,
  options: IAutoMovieMeshCrossingOptions | undefined,
  stopAtFirst: boolean,
  prepared?: IMeshCrossingSnapshot,
): IAutoMovieMeshCrossing[] {
  const allPairs: boolean = options?.allPairs === true;
  const tolerance: number = options?.interiorTolerance ?? 0;
  if (tolerance < 0 || tolerance >= 0.5)
    throw new Error("Mesh crossing interior tolerance needs a [0, 0.5) value.");
  const ours: readonly IMeshCrossingTriangle[] =
    prepared?.triangles ?? indexMeshCrossingTriangles(first!);
  if (ours.length === 0 || hierarchy === undefined) return [];
  const acceptTransverse: IAutoMovieMeshCrossingOptions["acceptTransversePoint"] =
    options?.acceptTransversePoint;
  const crossings: IAutoMovieMeshCrossing[] = [];
  let reach: number = reachOf(hierarchy);
  const subject = prepared?.hierarchy;
  if (subject) reach = Math.max(reach, reachOf(subject));
  else for (const triangle of ours) reach = Math.max(reach, reachOf(triangle));
  const rounding: number = placedCoordinateRounding(reach);
  // Match the padded box test of the candidate walk, including touching faces.
  if (subject) {
    for (let axis = 0; axis < 3; ++axis)
      if (hierarchy.high[axis]! + 2 * rounding < subject.low[axis]! ||
          hierarchy.low[axis]! - 2 * rounding > subject.high[axis]!) return [];
  }
  for (const triangle of ours) {
    const candidates: IMeshCrossingTriangle[] =
      collectSpatialQueryCandidates(
        hierarchy,
        triangle,
        cell,
        "overlap",
        spanMeshCrossingPlane(triangle, rounding),
        2 * rounding,
      );
    let pierced: IMeshCrossingTriangle | undefined;
    let flat: IMeshCrossingTriangle | undefined;
    for (const candidate of candidates) {
      if (
        trianglesPierce(
          triangle.corners,
          candidate.corners,
          tolerance,
          acceptTransverse === undefined
            ? undefined
            : (point: readonly number[]): boolean =>
                acceptTransverse(point, triangle.ordinal, candidate.ordinal),
        )
      ) {
        if (stopAtFirst)
          return [
            {
              triangle: triangle.ordinal,
              other: candidate.ordinal,
              coplanar: false,
            },
          ];
        if (allPairs) {
          crossings.push({
            triangle: triangle.ordinal,
            other: candidate.ordinal,
            coplanar: false,
          });
          continue;
        }
        pierced = candidate;
        break;
      }
      if (allPairs || stopAtFirst) {
        if (
          coplanarTrianglesOverlap(
            triangle.corners,
            candidate.corners,
            rounding,
          )
        ) {
          if (stopAtFirst)
            return [
              {
                triangle: triangle.ordinal,
                other: candidate.ordinal,
                coplanar: true,
              },
            ];
          crossings.push({
            triangle: triangle.ordinal,
            other: candidate.ordinal,
            coplanar: true,
          });
        }
      } else if (
        flat === undefined &&
        coplanarTrianglesOverlap(triangle.corners, candidate.corners, rounding)
      )
        flat = candidate;
    }
    if (allPairs) continue;
    const witness: IMeshCrossingTriangle | undefined = pierced ?? flat;
    if (witness !== undefined)
      crossings.push({
        triangle: triangle.ordinal,
        other: witness.ordinal,
        coplanar: pierced === undefined,
      });
  }
  return crossings;
}

/** Largest absolute coordinate of a box. */
function reachOf(box: {
  readonly low: readonly number[];
  readonly high: readonly number[];
}): number {
  const { low, high } = box;
  return Math.max(
    Math.abs(low[0]!),
    Math.abs(low[1]!),
    Math.abs(low[2]!),
    Math.abs(high[0]!),
    Math.abs(high[1]!),
    Math.abs(high[2]!),
  );
}
