import { humanFinding } from "./humanFinding";

/** The same finding applies when no weight was given or none could be used. */
export function missingHumanWeight(): ReturnType<typeof humanFinding> {
  return humanFinding(
    "human.segments",
    "unsupported",
    ["massKg"],
    "a weight in kilograms, a survey prior or a weighed part",
    "The weight of this person is not stated, so the masses of the parts are unknown.",
  );
}
