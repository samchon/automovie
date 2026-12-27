import type { IAutoMovieHumanPreparedSkin } from "@automovie/interface";

/**
 * Station that the realization gave a vertex, before its owner's span was brought to 0 and 1.
 *
 * A chart whose stations count sections, as the ring of the lids does, is read by them. The share of the span does not
 * tell the section, for a part of the ring can be cut away.
 */
export function stationOnHumanChart(
  { coordinates, stationSpans }: Pick<IAutoMovieHumanPreparedSkin, "stationSpans"> & { readonly coordinates: ArrayLike<number> },
  vertex: number,
): number {
  const owner: number = coordinates[3 * vertex]!;
  const from: number = stationSpans[2 * owner]!;
  const span: number = stationSpans[2 * owner + 1]! - from;
  const share: number = coordinates[3 * vertex + 1]!;
  if (share === 0) return from;
  if (share === 1) return stationSpans[2 * owner + 1]!;
  const station: number = from + share * span;
  // Division and multiplication can move a point on a section boundary to
  // the other side. Restore the half section only if it has this exact encoding.
  const half: number = Math.round(station * 2) / 2;
  return (half - from) / span === share ? half : station;
}
