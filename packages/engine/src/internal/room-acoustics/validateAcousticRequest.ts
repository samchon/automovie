import type { IAutoMovieAcousticRequest } from "@automovie/interface";

import { AutoMovieEngineAnalysisMaxSamples } from "../../analysis/AutoMovieEngineAnalysisMaxSamples";
import { assertAnalysisTargets } from "../analysis-run/assertAnalysisTargets";

/*
 * Check headers, positive volume/surface areas, absorption fractions,
 * nonnegative transmission loss and source fields and receiver positions;
 * per-list ids are unique and receiver count is capped. Throws the first defect
 * without modifying inputs; nested typed shape is assumed and derived energy is
 * unchecked.
 *
 * Linear member/target scans use per-list id sets, released on return or throw;
 * no validation result persists across studies.
 */
export function validateAcousticRequest(request: IAutoMovieAcousticRequest): void {
  for (const [label, value] of [
    ["subject", request.subject],
    ["input revision", request.inputRevision],
  ] as const)
    if (value.trim().length === 0)
      throw new Error(`an acoustic study must state a non-blank ${label}`);
  if (request.volume <= 0)
    throw new Error(
      `a room volume must be above zero, but was ${request.volume}`,
    );
  if (request.surfaces.length === 0)
    throw new Error("an acoustic study needs at least one absorbing surface");
  const surfaces: Set<string> = new Set<string>();
  for (const surface of request.surfaces) {
    if (surfaces.has(surface.id))
      throw new Error(`acoustic surface "${surface.id}" is declared twice`);
    surfaces.add(surface.id);
    if (surface.area <= 0)
      throw new Error(
        `acoustic surface "${surface.id}" area must be above zero, but was ${surface.area}`,
      );
    if (surface.absorption < 0 || surface.absorption > 1)
      throw new Error(
        `acoustic surface "${surface.id}" absorption must be a fraction within [0, 1], but was ${surface.absorption}`,
      );
  }
  const partitions: Set<string> = new Set<string>();
  for (const partition of request.partitions) {
    if (partitions.has(partition.id))
      throw new Error(`acoustic partition "${partition.id}" is declared twice`);
    partitions.add(partition.id);
    if (partition.area <= 0)
      throw new Error(
        `acoustic partition "${partition.id}" area must be above zero, but was ${partition.area}`,
      );
    if (partition.transmissionLoss < 0)
      throw new Error(
        `acoustic partition "${partition.id}" transmission loss must be at or above zero, because a partition cannot transmit more energy than reaches it, but was ${partition.transmissionLoss}`,
      );
  }
  const sources: Set<string> = new Set<string>();
  for (const source of request.sources) {
    if (sources.has(source.id))
      throw new Error(`acoustic source "${source.id}" is declared twice`);
    sources.add(source.id);
    if (source.directivity <= 0)
      throw new Error(
        `acoustic source "${source.id}" directivity must be above zero, but was ${source.directivity}`,
      );
  }
  if (request.receivers.length > AutoMovieEngineAnalysisMaxSamples)
    throw new Error(
      `an acoustic study carries one sample per receiver and may not exceed ${AutoMovieEngineAnalysisMaxSamples}, but had ${request.receivers.length}`,
    );
  const receivers: Set<string> = new Set<string>();
  for (const receiver of request.receivers) {
    if (receivers.has(receiver.id))
      throw new Error(`acoustic receiver "${receiver.id}" is declared twice`);
    receivers.add(receiver.id);
  }
  assertAnalysisTargets(request.targets);
}
