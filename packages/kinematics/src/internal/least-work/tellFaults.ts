import type { IAutoMovieMotionInterval } from "@automovie/interface";

import type { IFaults } from "./IFaults";
import type { IFinding } from "./IFinding";
import type { IFindings } from "./IFindings";
import type { IRequirement } from "./IRequirement";

/** Tell over a time where a requirement is missed and what could not be tested. */
export function tellFaults(
  { of, statement, bodies, reads, writes }: Pick<IRequirement, "of" | "statement" | "bodies" | "reads" | "writes">,
  window: IAutoMovieMotionInterval,
  { faults, missing, parts }: IFaults,
): IFindings {
  return {
    violations: faults.flatMap(
      (fault): IFinding[] => fault.worst === null ? [] : [{
        of,
        statement,
        bodies: Int32Array.from(bodies),
        ...fault,
        worst: fault.worst,
        reads,
        ...(writes === undefined ? {} : { writes }),
      }],
    ),
    untested: [
      ...(missing === null ? [] : [{ of, interval: window, missing }]),
      ...faults.flatMap(({ interval, worst, local }) => worst !== null ? [] : [{
        ...(local ? { local } : {}),
        of, interval, missing: "The local violation has no readable motion second.",
      }]),
    ],
    ...(parts === undefined ? {} : { parts }),
  };
}
