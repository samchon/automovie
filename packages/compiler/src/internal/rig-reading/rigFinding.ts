import type { IRigFinding } from "./IRigFinding";

/** One finding of the reading. It is an error where nothing else is stated. */
export function rigFinding(
  finding: Pick<IRigFinding, "kind" | "segments" | "value" | "expected" | "reason" | "fix"> &
    Partial<Pick<IRigFinding, "severity" | "feasible">>,
): IRigFinding {
  return {
    domain: "compiler",
    producer: "AutoMovieCompilerRigReading.install",
    severity: "error",
    path: "",
    sources: [],
    iterations: [],
    ...finding,
  };
}
