import type { IAutoMovieConstructionRealization } from "@automovie/interface";

import type { IRegisteredHumanConstruction } from "../registered-construction/IRegisteredHumanConstruction";
import { markHumanSkinRows } from "./markHumanSkinRows";

/**
 * Copy the indexed surface before evaluating any skin vertex fields.
 *
 * Trimming may remove the final triangle incident to a construction point.
 * Such a point cannot be attached to a skin triangle and cannot define the
 * endpoints of the retained material chart. Follow Open3D v0.19.0,
 * TriangleMesh::RemoveUnreferencedVertices. Mark the incident rows, copy
 * positions and their attributes in original order and remap every triangle.
 * Reuse the mark table for the new indices. Distinct chart rows at a seam
 * survive even when their rest positions coincide.
 * https://github.com/isl-org/Open3D/blob/v0.19.0/cpp/open3d/geometry/TriangleMesh.cpp#L719-L759
 * Open3D, copyright (c) 2018-2023 www.open3d.org, MIT license.
 * https://github.com/isl-org/Open3D/blob/v0.19.0/LICENSE
 *
 * Positions and indices become the prepared mesh's own arrays. The input
 * charts and owner labels are read-only during preparation. Keep the raw
 * stations for binding. The separate normalized chart measures the span of
 * each owner on the surviving rows, including distinct seam coordinates.
 *
 * @param source Realized surface before skin preparation.
 * @param onRemap Receive null for identity, otherwise the retained ordinal
 *   or -1 for each original row. The map is final and safe to retain.
 */
export function copyHumanSkinSurface(
  source: IAutoMovieConstructionRealization.IMesh | IRegisteredHumanConstruction.IPacked["mesh"],
  onRemap?: (rawToRetained: Int32Array | null) => void,
): IAutoMovieConstructionRealization.IMesh & {
  readonly normalizedCoordinates: Float64Array;
  normalize(owner: number, station: number): number;
} {
  const count: number = source.positions.length / 3;
  const { remap, used } = markHumanSkinRows(count, source.indices);
  const minimum: Float64Array = new Float64Array(source.owners.length).fill(
    Infinity,
  );
  const maximum: Float64Array = new Float64Array(source.owners.length).fill(
    -Infinity,
  );
  function measure(owner: number, station: number, phase: number): void {
    if (!Number.isSafeInteger(owner) || owner < 0 || owner >= minimum.length ||
        !Number.isFinite(station) || !Number.isFinite(phase))
      throw new Error("Invalid material coordinate on a retained skin vertex");
    if (station < minimum[owner]!) minimum[owner] = station;
    if (station > maximum[owner]!) maximum[owner] = station;
  }
  let positions: number[];
  let indices: number[];
  let coordinates: number[];
  if (used === count) {
    positions = Array.from(source.positions);
    indices = Array.from(source.indices);
    coordinates = Array.isArray(source.coordinates) ? source.coordinates : Array.from(source.coordinates);
    for (let i: number = 0; i < 3 * count; i += 3)
      measure(coordinates[i]!, coordinates[i + 1]!, coordinates[i + 2]!);
  } else {
    positions = new Array<number>(3 * used);
    coordinates = new Array<number>(3 * used);
    let next: number = 0;
    for (let v: number = 0; v < count; ++v) {
      if (remap[v] === 0) {
        remap[v] = -1;
        continue;
      }
      remap[v] = next;
      const from: number = 3 * v;
      const to: number = 3 * next++;
      const owner: number = source.coordinates[from]!;
      const station: number = source.coordinates[from + 1]!;
      measure(owner, station, source.coordinates[from + 2]!);
      positions[to] = source.positions[from]!;
      positions[to + 1] = source.positions[from + 1]!;
      positions[to + 2] = source.positions[from + 2]!;
      coordinates[to] = owner;
      coordinates[to + 1] = station;
      coordinates[to + 2] = source.coordinates[from + 2]!;
    }
    indices = Array.from(source.indices, (v: number): number => remap[v]!);
  }
  const spans: Float64Array = maximum;
  for (let owner: number = 0; owner < spans.length; ++owner)
    spans[owner] = maximum[owner]! - minimum[owner]!;
  function normalize(owner: number, station: number): number {
    const span: number = spans[owner]!;
    return span > 1e-9 ? (station - minimum[owner]!) / span : 0;
  }
  const normalizedCoordinates: Float64Array = new Float64Array(3 * used);
  for (let i: number = 0; i < 3 * used; i += 3) {
    const owner: number = coordinates[i]!;
    const span: number = spans[owner]!;
    if (!Number.isFinite(span))
      throw new Error("Invalid material coordinate span on a retained skin owner");
    normalizedCoordinates[i] = owner;
    normalizedCoordinates[i + 1] = normalize(owner, coordinates[i + 1]!);
    normalizedCoordinates[i + 2] = coordinates[i + 2]!;
  }
  onRemap?.(used === count ? null : remap);
  return {
    positions,
    indices,
    coordinates,
    owners: source.owners,
    normalizedCoordinates,
    normalize,
  };
}
