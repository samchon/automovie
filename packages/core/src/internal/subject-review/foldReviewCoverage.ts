import {
  IAutoMovieSubjectReviewUnit,
  IAutoMovieSubjectReviewViewpoint,
  type IAutoMovieCurrentSubjectReviewObservation,
  type IAutoMovieSubjectReviewCoverage,
  type IAutoMovieSubjectReviewCurrentContext,
} from "@automovie/interface";

import { compareCodeUnits } from "../text-order/compareCodeUnits";
import { isComplete } from "./isComplete";
import { isCurrentObservationContext } from "./isCurrentObservationContext";
import { validateCurrentContext } from "./validateCurrentContext";
import { validateViewpointPlan } from "./validateViewpointPlan";

export function foldReviewCoverage(
  unit: IAutoMovieSubjectReviewUnit,
  current: IAutoMovieSubjectReviewCurrentContext,
  viewpoints: readonly IAutoMovieSubjectReviewViewpoint[],
  observations: readonly IAutoMovieCurrentSubjectReviewObservation[],
): IAutoMovieSubjectReviewCoverage {
  validateCurrentContext(unit, current);
  validateViewpointPlan(viewpoints);
  const planned: string[] = viewpoints.map(
    (viewpoint: IAutoMovieSubjectReviewViewpoint): string => viewpoint.id,
  );
  const plannedSet: Set<string> = new Set(planned);
  const observedSet: Set<string> = new Set<string>();
  const staleSet: Set<string> = new Set<string>();
  const unplannedSet: Set<string> = new Set<string>();
  let foreign: number = 0;
  let duplicates: number = 0;
  for (const candidate of observations) {
    if (
      !isComplete(candidate) ||
      candidate.productionId !== current.productionId ||
      candidate.subject !== unit.description.id ||
      candidate.target.shot !== current.target.shot ||
      candidate.target.subject !== current.target.subject
    ) {
      ++foreign;
      continue;
    }
    if (!plannedSet.has(candidate.viewpoint)) {
      if (isCurrentObservationContext(candidate, current))
        unplannedSet.add(candidate.viewpoint);
      else ++foreign;
      continue;
    }
    if (!isCurrentObservationContext(candidate, current)) {
      staleSet.add(candidate.viewpoint);
      continue;
    }
    if (observedSet.has(candidate.viewpoint)) ++duplicates;
    else observedSet.add(candidate.viewpoint);
  }
  const observed: string[] = planned.filter((id: string): boolean =>
    observedSet.has(id),
  );
  const missing: string[] = planned.filter(
    (id: string): boolean => !observedSet.has(id),
  );
  const stale: string[] = planned.filter(
    (id: string): boolean => staleSet.has(id) && !observedSet.has(id),
  );
  return {
    state:
      planned.length === 0
        ? "indeterminate"
        : observed.length === planned.length
          ? "reviewed"
          : observed.length !== 0
            ? "partial"
            : stale.length !== 0
              ? "stale"
              : "not-run",
    planned,
    observed,
    missing,
    stale,
    unplanned: [...unplannedSet].sort(compareCodeUnits),
    foreign,
    duplicates,
  };
}
