import {
  IAutoMovieSoftBodyDomain,
  IAutoMovieSoftBodyState,
} from "@automovie/interface";

import { simulateSoftBody } from "./simulateSoftBody";
import { softBodyStepAt } from "./softBodyStepAt";

/*
 * Sample the static cloth trajectory at a shot second by snapping to its
 * fixed-clock step. Negative time samples rest; a step past the declared budget
 * throws from the solve. This public sampling API currently has no
 * production/viewer caller.
 */
export function sampleSoftBody(
  domain: IAutoMovieSoftBodyDomain,
  time: number,
  state: string | null = null,
): IAutoMovieSoftBodyState {
  const step: number = softBodyStepAt(domain, time);
  return simulateSoftBody(domain, step, state);
}
