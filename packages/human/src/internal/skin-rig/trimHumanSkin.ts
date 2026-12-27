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
  function keep(values: ArrayLike<number>): number[] {
    const kept: number[] = [];
    for (const v of vertices)
      kept.push(values[3 * v]!, values[3 * v + 1]!, values[3 * v + 2]!);
    return kept;
  }
  const positions: number[] = keep(source.positions);
  const coordinates: number[] = keep(source.coordinates);
  const indices: number[] = Array.from(
    source.indices,
    (v: number): number => rows[v]!,
  );

  const spans: { from: number; to: number }[] = source.owners.map(() => ({
    from: Infinity,
    to: -Infinity,
  }));
  for (let i: number = 0; i < coordinates.length; i += 3) {
    const span: { from: number; to: number } | undefined =
      spans[coordinates[i]!];
    if (span === undefined)
      throw new Error("Invalid material coordinate on a retained skin vertex");
    span.from = Math.min(span.from, coordinates[i + 1]!);
    span.to = Math.max(span.to, coordinates[i + 1]!);
  }
  function normalize(owner: number, station: number): number {
    const { from, to }: { from: number; to: number } = spans[owner]!;
    return to - from > 1e-9 ? (station - from) / (to - from) : 0;
  }
  onRemap?.(vertices.length === count ? null : rows);
  return {
    positions,
    indices,
    coordinates,
    owners: source.owners,
    normalizedCoordinates: Float64Array.from(
      coordinates,
      (value: number, i: number): number =>
        i % 3 === 1 ? normalize(coordinates[i - 1]!, value) : value,
    ),
    stationSpans: Float64Array.from(
      spans.flatMap(({ from, to }) => (from > to ? [0, 0] : [from, to])),
    ),
    normalize,
  };
}
