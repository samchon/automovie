import type { IRigFinding } from "./IRigFinding";

/** One finding about a made rig. It is an error where nothing else is stated. */
export function rigFinding(
  finding: Pick<IRigFinding, "kind" | "segments" | "value" | "expected" | "reason" | "fix"> &
    Partial<Pick<IRigFinding, "severity" | "feasible">>,
): IRigFinding {
  return {
    domain: "compiler",
    producer: "AutoMovieKinematicsRigMaking",
    severity: "error",
    path: "",
    sources: [],
    iterations: [],
    ...finding,
  };
}
