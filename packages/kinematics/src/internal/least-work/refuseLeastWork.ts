import type { IAutoMovieStagingResult } from "@automovie/interface";

import { stagedFinding } from "../staged-motion/stagedFinding";


/** Refuse a request to one of the services that lay, check and fold a movement. */
export function refuseLeastWork(
  ...finding: Parameters<typeof stagedFinding>
): IAutoMovieStagingResult<never> {
  return {
    success: false,
    value: null,
    errors: [stagedFinding(...finding)],
  };
}
