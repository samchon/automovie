import { AutoMovieGeometryText } from "@automovie/geometry";
import {
  IAutoMovieCompiledInstanceSet,
  IAutoMovieSemanticMaskGap,
  type IAutoMovieRenderSubject,
} from "@automovie/interface";

import { AutoMovieFilmSemanticMaskMaxEntries } from "../../render/AutoMovieFilmSemanticMaskMaxEntries";

import type { IClaim } from "./IClaim";
import type { ICollectSlotClaimsResult } from "./ICollectSlotClaimsResult";

const compareCodeUnits = AutoMovieGeometryText.compareCodeUnits;

/*
 * Per-slot claims for instanced sets, and the sets that did not fit.
 *
 * Sets are considered in ascending id order and a set is addressed only while
 * the running total stays inside the bound, so whether one set's slots are
 * addressed never depends on how the caller ordered the array. A set that does
 * not fit keeps its set-level colour and is listed in `unaddressed`.
 */
export function collectSlotClaims(
  subject: IAutoMovieRenderSubject,
  entities: number,
): ICollectSlotClaimsResult {
  const claims: IClaim[] = [];
  const unaddressed: IAutoMovieSemanticMaskGap[] = [];
  let total: number = entities;
  for (const instanceSet of [...(subject.instanceSets ?? [])].sort(
    (
      left: IAutoMovieCompiledInstanceSet,
      right: IAutoMovieCompiledInstanceSet,
    ): number => compareCodeUnits(left.id, right.id),
  )) {
    if (total + instanceSet.count > AutoMovieFilmSemanticMaskMaxEntries) {
      unaddressed.push({
        instanceSet: instanceSet.id,
        slots: instanceSet.count,
        reason: `addressing ${instanceSet.count} slots would take the mask past its bounded maximum of ${AutoMovieFilmSemanticMaskMaxEntries} entries`,
        remedy: `split "${instanceSet.id}" into smaller sets, or read per-slot identity from the compiled instance runtime instead of the mask`,
      });
      continue;
    }
    total += instanceSet.count;
    for (let index: number = 0; index < instanceSet.count; ++index)
      claims.push({
        id: `instance-slot:${instanceSet.id}#${index}`,
        kind: "instance-slot",
        label: null,
        owner: `instance-set:${instanceSet.id}`,
        nodes: [],
        slot: { instanceSet: instanceSet.id, index },
      });
  }
  return { claims, unaddressed };
}
