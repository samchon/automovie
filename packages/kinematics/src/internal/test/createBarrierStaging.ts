import * as testInputs from "@automovie/config/test-inputs";
import type { IAutoMovieStaging } from "@automovie/interface";

/**
 * Two bodies that share nothing. A ball leaves a height of 1 m with 6 m/s upward. A
 * barrier turns about one hinge from 0 degrees at 0 s to `angle` at 2 s, and stays
 * there until `end`.
 */
export function createBarrierStaging({ angle = 80, end = 10 }: { readonly angle?: number; readonly end?: number } = {}): IAutoMovieStaging {
  return testInputs.createBarrierStaging({ angle, end });
}
