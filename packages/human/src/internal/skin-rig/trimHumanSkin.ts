import { AutoMovieGeometryMeshInspectionOperations } from "@automovie/geometry";
import type { IAutoMovieConstructionRealization } from "@automovie/interface";

import type { IRegisteredHumanConstruction } from "./IRegisteredHumanConstruction";

/**
 * Copy the skin's surface without the construction points that no triangle
 * uses, and measure each owner's span of stations on what is left.
 *
 * A trimmed point has no place on the skin and cannot end a material chart. The
 * stations themselves are kept for the binding beside the normalized ones.
 *
 * @param source Realized surface before the skin's preparation.
 * @param onRemap Receives the new row of each old one, -1 where it was dropped,
 *   or null when every row stayed. The map is final and safe to retain.
 */
export function trimHumanSkin(
  source:
    | IAutoMovieConstructionRealization.IMesh
    | IRegisteredHumanConstruction.IPacked["mesh"],
  onRemap?: (rawToRetained: Int32Array | null) => void,
): IAutoMovieConstructionRealization.IMesh & {
  /** Owner, station from 0 to 1 along the owner's span, and phase. */
  readonly normalizedCoordinates: Float64Array;
  /** Stations at 0 and at 1 of each owner's span, two for each owner. Both are zero without a vertex. */
  readonly stationSpans: Float64Array;
  normalize(owner: number, station: number): number;
} {
  const count: number = source.positions.length / 3;
  const { vertices, rows }: AutoMovieGeometryMeshInspectionOperations.ICompactMeshVertices =
    AutoMovieGeometryMeshInspectionOperations.compactMeshVertices(
      count,
      source.indices,
    );
  const positions = new Array<number>(3 * vertices.length);
  const coordinates = new Array<number>(positions.length);
  const indices = new Array<number>(source.indices.length);
  for (let i = 0; i < indices.length; ++i) indices[i] = rows[source.indices[i]!]!;
  const spans: { from: number; to: number }[] = source.owners.map(() => ({
    from: Infinity,
    to: -Infinity,
  }));
  // Take position and chart together in retained order. Only retained
  // stations contribute to the span, even on a folded or split seam.
  for (let v = 0; v < vertices.length; ++v) {
    const from = 3 * vertices[v]!;
    const i = 3 * v;
    const owner = source.coordinates[from]!;
    const station = source.coordinates[from + 1]!;
    const span = spans[owner];
    if (span === undefined)
      throw new Error("Invalid material coordinate on a retained skin vertex");
    span.from = Math.min(span.from, station);
    span.to = Math.max(span.to, station);
    positions[i] = source.positions[from]!;
    positions[i + 1] = source.positions[from + 1]!;
    positions[i + 2] = source.positions[from + 2]!;
    coordinates[i] = owner;
    coordinates[i + 1] = station;
    coordinates[i + 2] = source.coordinates[from + 2]!;
  }
  function normalize(owner: number, station: number): number {
    const { from, to }: { from: number; to: number } = spans[owner]!;
    return to - from > 1e-9 ? (station - from) / (to - from) : 0;
  }
  const normalizedCoordinates = new Float64Array(coordinates);
  for (let i = 0; i < coordinates.length; i += 3)
    normalizedCoordinates[i + 1] = normalize(coordinates[i]!, coordinates[i + 1]!);
  onRemap?.(vertices.length === count ? null : rows);
  return {
    positions,
    indices,
    coordinates,
    owners: source.owners,
    normalizedCoordinates,
    stationSpans: Float64Array.from(
      spans.flatMap(({ from, to }) => (from > to ? [0, 0] : [from, to])),
    ),
    normalize,
  };
}
