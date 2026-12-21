import { AutoMovieGeometryMeshInspectionOperations } from "@automovie/geometry";
import type {
  IAutoMovieHumanPreparedSkin,
  IAutoMovieHumanPreparedSkinMouthPart,
} from "@automovie/interface";

import type { IPreparedMeshBuffers } from "../skin-rig/archive/IPreparedMeshBuffers";
import { readPreparedMeshBuffers } from "../skin-rig/archive/readPreparedMeshBuffers";
import { HUMAN_CANONICAL_UV_CHARTS } from "./HUMAN_CANONICAL_UV_CHARTS";
import type { IHumanCanonicalChartEntry } from "./IHumanCanonicalChartEntry";
import type { IHumanCanonicalPartChart } from "./IHumanCanonicalPartChart";
import type { IHumanCanonicalUvPartition } from "./IHumanCanonicalUvPartition";
import type { IHumanEyeChartPartition } from "./IHumanEyeChartPartition";
import { partitionHumanEyeGlobeCharts } from "./partitionHumanEyeGlobeCharts";

/**
 * Assign canonical semantic UV/UDIM charts across a prepared human figure's
 * body skin, split eye interiors/corneal exteriors, and optional mouth parts
 * (teeth/gums and tongue), and verify disjointness and exhaustiveness through
 * `AutoMovieGeometryMeshInspectionOperations.validateMeshChartPartition`.
 *
 * Source: `google/GNM@786bc242b0c37c40009c585baf5de4a3ee1c4539` (Apache-2.0),
 * `gnm/shape/gnm_udim.py:30-127`.
 *
 * Chart assignment follows the fixed canonical table independent of component
 * array order and skips absent optional parts (such as omitted mouth or eye
 * meshes) without shifting any remaining tile ID.
 */
export function assignHumanCanonicalUvCharts(
  prepared: Pick<IAutoMovieHumanPreparedSkin, "bodyMesh" | "eyeMeshes"> & {
    readonly mouthMeshes?: readonly IAutoMovieHumanPreparedSkinMouthPart[];
  },
): IHumanCanonicalUvPartition {
  function chartById(
    id: IHumanCanonicalChartEntry["id"],
  ): IHumanCanonicalChartEntry {
    return HUMAN_CANONICAL_UV_CHARTS.find(
      (entry: IHumanCanonicalChartEntry): boolean => entry.id === id,
    )!;
  }

  const charts: IHumanCanonicalPartChart[] = [];
  const eyes: IHumanEyeChartPartition[] = [];
  let offset: number = 0;

  const bodyIndices: ArrayLike<number> | null =
    readPreparedMeshBuffers(prepared.bodyMesh)?.indices ??
    prepared.bodyMesh.indices;
  if (bodyIndices === null || bodyIndices.length % 3 !== 0)
    throw new RangeError("Canonical UV partition requires an indexed body mesh.");
  const bodyFaces: number = bodyIndices.length / 3;
  const skinIndices: Int32Array = new Int32Array(bodyFaces);
  for (let f: number = 0; f < bodyFaces; ++f) skinIndices[f] = offset + f;
  charts.push({
    partId: "body",
    chart: chartById("skin"),
    faceIndices: skinIndices,
  });
  offset += bodyFaces;

  for (const eye of prepared.eyeMeshes) {
    const buffers: IPreparedMeshBuffers | undefined = readPreparedMeshBuffers(eye.mesh);
    const positions: ArrayLike<number> = buffers?.positions ?? eye.mesh.positions;
    const indices: ArrayLike<number> | null = buffers?.indices ?? eye.mesh.indices;
    if (indices === null || indices.length % 3 !== 0)
      throw new RangeError(`Canonical UV partition requires an indexed eye mesh (${eye.name}).`);
    const side: "left" | "right" = eye.bone === "leftEye" ? "left" : "right";
    const split: IHumanEyeChartPartition = partitionHumanEyeGlobeCharts(
      side,
      positions,
      indices,
    );
    eyes.push(split);
    const interiorGlobal: Int32Array = new Int32Array(split.interiorFaces.length);
    for (let i: number = 0; i < split.interiorFaces.length; ++i)
      interiorGlobal[i] = offset + split.interiorFaces[i]!;
    const exteriorGlobal: Int32Array = new Int32Array(split.exteriorFaces.length);
    for (let i: number = 0; i < split.exteriorFaces.length; ++i)
      exteriorGlobal[i] = offset + split.exteriorFaces[i]!;
    charts.push(
      { partId: eye.name, chart: split.interiorChart, faceIndices: interiorGlobal },
      { partId: eye.name, chart: split.exteriorChart, faceIndices: exteriorGlobal },
    );
    offset += indices.length / 3;
  }

  for (const part of prepared.mouthMeshes ?? []) {
    const buffers: IPreparedMeshBuffers | undefined = readPreparedMeshBuffers(part.mesh);
    const indices: ArrayLike<number> | null = buffers?.indices ?? part.mesh.indices;
    if (indices === null || indices.length % 3 !== 0)
      throw new RangeError(`Canonical UV partition requires an indexed mouth mesh (${part.name}).`);
    const faceCount: number = indices.length / 3;
    const faceIndices: Int32Array = new Int32Array(faceCount);
    for (let f: number = 0; f < faceCount; ++f) faceIndices[f] = offset + f;
    const chartId: IHumanCanonicalChartEntry["id"] =
      part.name.includes("tongue") || part.material.includes("tongue")
        ? "tongue"
        : "teethAndGums";
    charts.push({
      partId: part.name,
      chart: chartById(chartId),
      faceIndices,
    });
    offset += faceCount;
  }

  // Group multi-part regions (e.g. upper + lower teeth/gums) by canonical chart id
  // in canonical table order before verifying exact disjoint & exhaustive coverage.
  const grouped: Map<IHumanCanonicalChartEntry["id"], number[]> = new Map();
  for (const entry of charts) {
    const list: number[] = grouped.get(entry.chart.id) ?? [];
    for (let i: number = 0; i < entry.faceIndices.length; ++i)
      list.push(entry.faceIndices[i]!);
    grouped.set(entry.chart.id, list);
  }
  const assignments: { readonly chartId: string; readonly faceIndices: Int32Array }[] = [];
  for (const canonical of HUMAN_CANONICAL_UV_CHARTS) {
    const list: number[] | undefined = grouped.get(canonical.id);
    if (list !== undefined)
      assignments.push({
        chartId: canonical.id,
        faceIndices: Int32Array.from(list),
      });
  }

  const check: ReturnType<
    typeof AutoMovieGeometryMeshInspectionOperations.validateMeshChartPartition
  > = AutoMovieGeometryMeshInspectionOperations.validateMeshChartPartition(
    offset,
    assignments,
  );
  if (!check.valid)
    throw new Error(
      `Invalid human canonical UV partition: ${check.overlaps.length} overlaps, ${check.outOfRangeFaces.length} out-of-range, ${check.unassignedCount} unassigned.`,
    );

  return { totalFaces: offset, charts, eyes };
}
