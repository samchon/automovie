import type { IAutoMovieViolationAppendSink } from "@automovie/interface";

import type { IReadingFinding } from "../rig-reading/IReadingFinding";
import type { IReadingReport } from "../rig-reading/IReadingReport";

/**
 * Tell the faults of a rig as those of the model that carries it.
 *
 * @param path Path of the rig in the model.
 */
export function tellRigFindings(
  { errors, told, warnings }: IReadingReport,
  path: string,
  collector: IAutoMovieViolationAppendSink,
): void {
  for (const finding of [...errors, ...told, ...warnings]) {
    const { kind, segments, expected, reason, value, severity }: IReadingFinding = finding;
    collector.push(
      kind === "range" || kind === "missing" ? kind : "type",
      segments.reduce<string>(
        (place, segment) => (typeof segment === "number"
          ? `${place}[${segment}]`
          : `${place}.${segment}`),
        path,
      ),
      `${expected}. ${reason}`,
      value,
      undefined,
      severity === "warning" ? "warning" : "error",
    );
  }
}
