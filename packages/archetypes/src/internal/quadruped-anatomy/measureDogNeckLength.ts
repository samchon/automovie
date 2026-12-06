import { AutoMovieEngineVector3 } from "@automovie/engine";

import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/AutoMovieArchetypeQuadrupedBody";
import { rigQuadrupedBodyArchetype } from "./rigQuadrupedBodyArchetype";
import { buildDogBody } from "./buildDogBody";
import type { DogCohort } from "./DogCohort";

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
  return AutoMovieEngineVector3.length(
    AutoMovieEngineVector3.subtract(rig.poll, rig.neck),
  );
}
