import type { IAutoMovieStagingResult } from "@automovie/interface";

import { leastWorkFinding } from "./leastWorkFinding";

/** Refuse a request to one of the services that lay, check and fold a movement. */
export function refuseLeastWork(
  ...finding: Parameters<typeof leastWorkFinding>
): IAutoMovieStagingResult<never> {
  return {
    success: false,
    value: null,
    errors: [leastWorkFinding(...finding)],
  };
}
