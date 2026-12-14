import type { IHumanModeAStationDomain } from "./IHumanModeAStationDomain";

/**
 * Extract each surface owner's observed millimetre station domain from raw
 * unnormalized realization coordinates (`[owner, stationMm, phase]`) (#5154).
 *
 * Mirrors the exact per-owner minimum/maximum scan performed during skin
 * preparation (`prepareHumanSkin`) so downstream Mode-A inversion recovers
 * every vertex's original material station without trimmed-face drift.
 *
 * @param coordinates Packed `[owner, stationMm, phase]` triples per vertex.
 * @param owners Surface owner names by owner index.
 * @returns Map from owner name to its observed `[minimum, maximum]` station domain in mm.
 */
export function extractHumanModeAStationDomains(
  coordinates: ArrayLike<number>,
  owners: readonly string[],
): Map<string, IHumanModeAStationDomain> {
  if (coordinates.length % 3 !== 0)
    throw new Error(
      "station domain extraction requires packed [owner, station, phase] triples",
    );
  const ownerCount: number = owners.length;
  const minByOwner: Float64Array = new Float64Array(ownerCount).fill(Infinity);
  const maxByOwner: Float64Array = new Float64Array(ownerCount).fill(-Infinity);
  const vertexCount: number = coordinates.length / 3;
  for (let v: number = 0; v < vertexCount; ++v) {
    const oi: number = coordinates[3 * v]!;
    if (oi !== Math.trunc(oi) || oi < 0 || oi >= ownerCount)
      throw new Error(
        "station domain extraction encountered out-of-range owner index at vertex " +
          v,
      );
    const station: number = coordinates[3 * v + 1]!;
    if (station < minByOwner[oi]!) minByOwner[oi] = station;
    if (station > maxByOwner[oi]!) maxByOwner[oi] = station;
  }
  const domains: Map<string, IHumanModeAStationDomain> = new Map();
  for (let oi: number = 0; oi < ownerCount; ++oi) {
    const minimum: number = minByOwner[oi]!;
    const maximum: number = maxByOwner[oi]!;
    domains.set(
      owners[oi]!,
      minimum <= maximum
        ? { minimum, maximum }
        : { minimum: 0, maximum: 0 },
    );
  }
  return domains;
}
