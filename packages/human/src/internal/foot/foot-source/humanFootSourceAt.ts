import { AutoMovieCoreLoftSectionNative } from "@automovie/core";
import { AutoMovieGeometryLoftViewRead } from "@automovie/geometry";
import type { IAutoMovieHumanFootSource } from "@automovie/interface";

import { humanCalibratedSection } from "../../result/humanCalibratedSection";
import { humanResultReason } from "../../result/humanResultReason";

/**
 * Read the complete native field without building a temporary loft or
 * substituting missing jets.
 */
export function humanFootSourceAt(
  owner: IAutoMovieHumanFootSource.ISource,
  station: number,
): IAutoMovieHumanFootSource.IStation {
  if (owner.region !== undefined) return owner.region.at(station);
  if (owner.field === undefined)
    throw new Error("A direct original contact has no prepared native field");
  const valuesResult = AutoMovieGeometryLoftViewRead.values(owner.field, station);
  if (!valuesResult.success) throw new Error(humanResultReason(valuesResult));
  const values = valuesResult.value;
  const jets = AutoMovieGeometryLoftViewRead.jets(owner.field, station);
  return {
    phase: humanCalibratedSection(AutoMovieCoreLoftSectionNative.phase(values)),
    jet:
      !jets.success ? null : humanCalibratedSection(AutoMovieCoreLoftSectionNative.jet(jets.value)),
    unavailable: !jets.success ? humanResultReason(jets) : null,
  };
}
