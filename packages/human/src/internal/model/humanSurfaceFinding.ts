import { humanFinding } from "./humanFinding";

/** The single refusal of every query that needs a realistic body surface. */
export function humanSurfaceFinding(producer: string): ReturnType<typeof humanFinding> {
  return humanFinding(producer, "unsupported", ["human", "parameters"],
    "a body loft preset resolved from the package's own measurements",
    "The package has no loft preset for a realistic body surface.");
}
