import type { IAutoMovieStagingCondition } from "@automovie/interface";

import { atMoment } from "./atMoment";
import { spanOf } from "./spanOf";

/** The question whether some bodies stand on their contacts all the time. It moves nothing. */
export function askBalance(...bodies: readonly string[]): IAutoMovieStagingCondition {
  return {
    type: "condition", id: "balanced", when: spanOf(atMoment("begin")),
    that: { type: "within", measure: { type: "support", bodies }, within: { least: 0 } },
  };
}
