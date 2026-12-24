import type { IAutoMovieCompilerFinding } from "@automovie/interface";

export function groupFinding(
  group: number,
  kind: "reference" | "duplicate" | "range" | "timing" | "service" | "contact" | "clearance" | "uncertain",
  value: unknown,
  expected: string,
  reason: string,
  segments: readonly (string | number)[] = [],
  time?: number,
): IAutoMovieCompilerFinding & { readonly axis: string } {
  const axis: string = `groupContacts[${group}]`;
  return {
    domain: "compiler",
    producer: "motion.groupContacts",
    kind,
    severity: "error",
    segments: ["groupContacts", group, ...segments],
    path: axis,
    axis,
    sources: [],
    iterations: [],
    value,
    expected,
    reason,
    fix: "Provide " + expected + ".",
    ...(time === undefined ? {} : { location: { filmTime: time } }),
  };
}
