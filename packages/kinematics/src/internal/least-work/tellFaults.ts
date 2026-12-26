import type { IAutoMovieMotionInterval } from "@automovie/interface";

import type { IFaults } from "./IFaults";
import type { IFinding } from "./IFinding";
import type { IFindings } from "./IFindings";
import type { IRequirement } from "./IRequirement";

/** Tell over a time where a requirement is missed and what could not be tested. */
export function tellFaults(
  { of, statement, bodies, reads }: Pick<IRequirement, "of" | "statement" | "bodies" | "reads">,
  window: IAutoMovieMotionInterval,
  { faults, missing, parts }: IFaults,
): IFindings {
  return {
    violations: faults.map(
      (fault): IFinding => ({
        of,
        statement,
        bodies: Int32Array.from(bodies),
        ...fault,
        reads,
      }),
    ),
    untested: missing === null ? [] : [{ of, interval: window, missing }],
    ...(parts === undefined ? {} : { parts }),
  };
}
