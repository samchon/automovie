import { AutoMovieCoreVector3 } from "@automovie/core";

import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/domestic/AutoMovieArchetypeQuadrupedBody";
import type { DogCohort } from "./DogCohort";
import { buildDogBody } from "./buildDogBody";
import { rigQuadrupedBodyArchetype } from "./rigQuadrupedBodyArchetype";

/**
 * Measure the constructed neck in metres from the same rig used to place tack.
 */
export function measureDogNeckLength(
  cohort: DogCohort,
  dimensions: Readonly<
    Partial<Record<AutoMovieArchetypeQuadrupedBody.Dimension, number>>
  >,
): number {
  const rig: AutoMovieArchetypeQuadrupedBody.IRig =
    rigQuadrupedBodyArchetype(buildDogBody(cohort), dimensions);
  return AutoMovieCoreVector3.length(
    AutoMovieCoreVector3.subtract(rig.poll, rig.neck),
  );
}
