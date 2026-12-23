import { AutoMovieGeometryMeshInspectionOperations } from "@automovie/geometry";
import type { IAutoMovieHumanEyeGlobe } from "@automovie/interface";

import { HUMAN_CANONICAL_UV_CHARTS } from "./HUMAN_CANONICAL_UV_CHARTS";
import type { IHumanCanonicalChartEntry } from "./IHumanCanonicalChartEntry";
import type { IHumanEyeChartPartition } from "./IHumanEyeChartPartition";

/**
 * Partition an eye globe's triangles into strictly disjoint, exhaustive
 * corneal exterior (`x > 0` within the scaled limbus radius) and interior
 * (sclera/iris/pupil) charts.
 *
 * Follows the strict face-membership and disjoint/exhaustive partition checks
 * of `google/GNM@786bc242b0c37c40009c585baf5de4a3ee1c4539` (Apache-2.0),
 * `gnm/shape/gnm_udim.py:32-127`, with the person's own limbus.
 *
 * A triangle joins the corneal exterior chart iff all three of its corners lie
 * on the anterior corneal cap (`x > 0` and `hypot(y, z) <= limbusRadius`).
 * Every remaining triangle joins the interior chart, and the partition is
 * verified through `validateMeshChartPartition`.
 *
 * @param side Wearer side (`"left"` or `"right"`).
 * @param positions Eye globe rest positions about its centre, local frame, metres.
 * @param indices Flat triangle vertex indices, three per triangle.
 * @param globe Eyeball of the person.
 */
export function partitionHumanEyeGlobeCharts(
  side: "left" | "right",
  positions: ArrayLike<number>,
  indices: ArrayLike<number>,
  globe: Pick<IAutoMovieHumanEyeGlobe.IDimensions, "limbusRadius" | "radial">,
): IHumanEyeChartPartition {
  if (positions.length % 3 !== 0 || indices.length % 3 !== 0)
    throw new RangeError("Eye globe chart partition requires aligned triangle mesh arrays.");
  const vertexCount: number = positions.length / 3;
  const faceCount: number = indices.length / 3;
  let equator: number = 0;
  for (let v: number = 0; v < vertexCount; ++v) {
    const rho: number = Math.hypot(positions[3 * v + 1]!, positions[3 * v + 2]!);
    if (rho > equator) equator = rho;
  }
  if (equator <= 0)
    throw new RangeError("Eye globe chart partition requires a positive globe radius.");

  const limbusRadius: number =
    (globe.limbusRadius * equator) / globe.radial;
  const limbusSquared: number = limbusRadius * limbusRadius;
  const cornealVertex: Uint8Array = new Uint8Array(vertexCount);
  for (let v: number = 0; v < vertexCount; ++v) {
    const x: number = positions[3 * v]!;
    if (x <= 0) continue;
    const y: number = positions[3 * v + 1]!;
    const z: number = positions[3 * v + 2]!;
    if (y * y + z * z <= limbusSquared) cornealVertex[v] = 1;
  }

  const interior: number[] = [];
  const exterior: number[] = [];
  for (let f: number = 0; f < faceCount; ++f) {
    const a: number = indices[3 * f]!;
    const b: number = indices[3 * f + 1]!;
    const c: number = indices[3 * f + 2]!;
    if (
      cornealVertex[a] === 1 &&
      cornealVertex[b] === 1 &&
      cornealVertex[c] === 1
    )
      exterior.push(f);
    else interior.push(f);
  }

  const interiorId: IHumanCanonicalChartEntry["id"] =
    side === "left" ? "leftEyeInterior" : "rightEyeInterior";
  const exteriorId: IHumanCanonicalChartEntry["id"] =
    side === "left" ? "leftEyeExterior" : "rightEyeExterior";
  const interiorChart: IHumanCanonicalChartEntry = HUMAN_CANONICAL_UV_CHARTS.find(
    (entry: IHumanCanonicalChartEntry): boolean => entry.id === interiorId,
  )!;
  const exteriorChart: IHumanCanonicalChartEntry = HUMAN_CANONICAL_UV_CHARTS.find(
    (entry: IHumanCanonicalChartEntry): boolean => entry.id === exteriorId,
  )!;
  const interiorFaces: Int32Array = Int32Array.from(interior);
  const exteriorFaces: Int32Array = Int32Array.from(exterior);

  const check: ReturnType<
    typeof AutoMovieGeometryMeshInspectionOperations.validateMeshChartPartition
  > = AutoMovieGeometryMeshInspectionOperations.validateMeshChartPartition(
    faceCount,
    [
      { chartId: interiorChart.id, faceIndices: interiorFaces },
      { chartId: exteriorChart.id, faceIndices: exteriorFaces },
    ],
  );
  if (!check.valid)
    throw new Error(
      `Invalid ${side} eye chart partition: ${check.overlaps.length} overlaps, ${check.outOfRangeFaces.length} out-of-range, ${check.unassignedCount} unassigned.`,
    );

  return {
    side,
    interiorChart,
    exteriorChart,
    interiorFaces,
    exteriorFaces,
    limbusRadius,
  };
}
