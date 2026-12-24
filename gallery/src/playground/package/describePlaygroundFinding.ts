import type { IAutoMovieError } from "@automovie/interface";

import { ArchetypeRegistry } from "../../archetypes/ArchetypeRegistry";
import { PlaygroundMotionRefusal } from "./PlaygroundMotionRefusal";

/**
 * Describe a finding on one line: where it is, why it was made and what to change.
 *
 * A finding of kind `range` or `reach` ends with its value when that is a number, such as
 * the degrees by which a joint exceeds its range.
 *
 * @param finding A finding of any domain.
 */
export function describePlaygroundFinding(finding: IAutoMovieError): string {
  const line: string = finding.domain === "motion" ? PlaygroundMotionRefusal.describe(finding)
    : finding.domain === "archetype" ? ArchetypeRegistry.describeError(finding)
      : `${describePlaygroundFinding.place(finding)}: ${finding.reason.replace(/\.$/, "")}. ${finding.fix}`;
  const { kind, value } = finding;
  return (kind === "range" || kind === "reach") && typeof value === "number"
    ? `${line} (value ${Number(value.toPrecision(6))})` : line;
}

export namespace describePlaygroundFinding {
  /**
   * The input at fault. A finding made while a frame is read has no path of a request, so
   * its own segments stand in, such as `leftArm.leftLowerArm.twist`.
   */
  export function place(finding: IAutoMovieError): string {
    return finding.path === "" && finding.domain === "compiler" ? finding.segments.join(".") : finding.path;
  }
}
