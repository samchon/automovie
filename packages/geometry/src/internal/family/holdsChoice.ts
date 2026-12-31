import type { IAutoMovieChoiceCondition } from "@automovie/interface";

import { familyFinding } from "./familyFinding";

/**
 * Tell whether something stands under the options that are chosen. Of a list every test has
 * to hold. A test on an axis on which nothing is chosen does not hold, and it is told, as
 * are tests that no choice meets together.
 */
export function holdsChoice(
  chosen: Readonly<Record<string, string>>,
  when: IAutoMovieChoiceCondition | readonly IAutoMovieChoiceCondition[] | undefined,
  tell: (fault: IFault) => void,
): boolean {
  if (!when) return true;
  const single: boolean = "axis" in when;
  const tests: readonly IAutoMovieChoiceCondition[] = "axis" in when
    ? [when]
    : when;
  const admitted: Map<string, readonly string[]> | undefined =
    tests.length > 1 ? new Map() : undefined;
  let stands: boolean = true;
  for (const [i, { axis, option }] of tests.entries()) {
    const at: readonly (string | number)[] = single ? ["when"] : ["when", i];
    if (!Object.hasOwn(chosen, axis)) {
      tell({
        axis,
        finding: (producer, path) =>
          familyFinding(
            producer,
            "reference",
            [...path, ...at, "axis"],
            axis,
            "Unknown selection.",
            "Name an axis on which an option is chosen.",
          ),
      });
      stands = false;
      continue;
    }
    const options: readonly string[] = typeof option === "string"
      ? [option]
      : option;
    const prior = admitted?.get(axis);
    const both: readonly string[] = prior ? options.filter((one) => prior.includes(one)) : options;
    if (!both.length)
      tell({
        finding: (producer, path) =>
          familyFinding(producer, "unsupported", [...path, ...at, "option"], options.join(", "),
            `No choice of ${axis} meets every test of it.`, "Ask for options that one choice can meet."),
      });
    admitted?.set(axis, both);
    stands &&= both.includes(chosen[axis]!);
  }
  return stands;
}

/** What is wrong with a test, to be placed by who reads the row. */
interface IFault {
  /** The axis on which nothing is chosen. */
  readonly axis?: string;

  readonly finding: (
    producer: string,
    path: readonly (string | number)[],
  ) => ReturnType<typeof familyFinding<"reference" | "unsupported">>;
}
