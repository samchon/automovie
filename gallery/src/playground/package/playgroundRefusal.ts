import type { IAutoMovieError } from "@automovie/interface";

import { ArchetypeRegistry } from "../../archetypes/ArchetypeRegistry";
import type { IPlaygroundRefusal } from "../structures/IPlaygroundRefusal";
import { PlaygroundConstraintRefusal } from "./PlaygroundConstraintRefusal";
import { PlaygroundMotionRefusal } from "./PlaygroundMotionRefusal";

/**
 * Keep the SDK's original film order. A consumer can wait at an earlier
 * second than the failed action's contact. Show the cause before the wait.
 *
 * @throws {Error} When a failure reaches the boundary without an error finding.
 */
export function playgroundRefusal(
  errors: readonly IAutoMovieError[],
  warnings?: readonly IAutoMovieError[],
): IPlaygroundRefusal {
  const primary: IAutoMovieError[] = [];
  const dependent: IAutoMovieError[] = [];
  for (const finding of errors)
    if (finding.domain === "motion" && finding.causedBy !== undefined)
      dependent.push(finding);
    else primary.push(finding);
  const error = primary[0] ?? dependent[0];
  if (error === undefined)
    throw new Error("A playground refusal needs at least one error finding");
  const feasible = "feasible" in error ? error.feasible : null;
  // Object keys can independently await the same missing cue. Collapse
  // only identical anonymous notices in the text, never the raw findings
  // or the occurrences of named consumers.
  const repeated = new Map<string, { line: string; count: number }>();
  const lines: { line: string; count: number }[] = [];
  for (const finding of [...primary, ...dependent]) {
    const line = finding.domain === "motion" ? PlaygroundMotionRefusal.describe(finding)
      : finding.domain === "archetype" ? ArchetypeRegistry.describeError(finding)
        : `${finding.path}: ${finding.reason}. ${finding.fix}`;
    const item = { line, count: 1 };
    if (finding.domain === "motion" && finding.causedBy !== undefined &&
        finding.performer === "" && finding.act === "" && finding.instance === 0 &&
        finding.kind === "participant" && finding.axis === "of") {
      const prior = repeated.get(line);
      if (prior !== undefined) {
        ++prior.count;
        continue;
      }
      repeated.set(line, item);
    }
    lines.push(item);
  }
  return {
    kind: error.domain === "constraint" && error.path === PlaygroundConstraintRefusal.MISSING_ACTION_PATH
      ? "dependency"
      : error.kind,
    message: lines.map(({ line, count }) =>
      count === 1 ? line : `${line} (${count} references)`,
    ).join("\n"),
    performer: (error.domain === "motion" && error.performer !== "" ? error.performer : error.location?.subject) ?? "",
    act: error.domain === "motion" ? error.act : error.location?.act ?? "",
    instance: error.domain === "motion" ? error.instance : error.location?.instance ?? 0,
    axis: error.domain === "motion" || error.domain === "archetype" ? error.axis : error.path,
    value: error.value,
    feasible: feasible === null || feasible === undefined ? null : error.expected,
    alternatives: feasible?.kind === "alternatives" ? [...feasible.values] : [],
    fix: error.fix,
    errors,
    ...(warnings === undefined ? {} : { warnings }),
  };
}
