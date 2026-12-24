import type {
  AutoMovieStagingFindingKind,
  IAutoMovieCompilerRegistry,
  IAutoMovieResolvedStaging,
  IAutoMovieStagingAnswer,
  IAutoMovieStagingOutcome,
  IAutoMovieStagingReport,
} from "@automovie/interface";

import { locateStatement } from "./locateStatement";
import { stagingFinding } from "./stagingFinding";

/**
 * Name every demand that the played motion does not meet.
 *
 * It reads the report and no solve, because only the finished motion says what was
 * reached. A demand that nothing could test is no success either.
 */
export function failMissed(props: {
  readonly staging: IAutoMovieResolvedStaging;
  readonly report: IAutoMovieStagingReport;
}): readonly IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>[] {
  return props.staging.statements.flatMap((resolved, number) => {
    const statement: (typeof resolved)["statement"] = resolved.statement;
    if ((statement.type !== "goal" && statement.type !== "condition") || statement.required !== true) return [];
    const missed: IAutoMovieStagingAnswer | undefined = props.report.statements[number]?.answers.find(
      (answer) => answer.outcome.type !== "met",
    );
    if (missed === undefined) return [];
    return [
      stagingFinding({
        kind: kindOf(missed.outcome),
        segments: [...locateStatement(props.staging.staging.statements, resolved.address), "required"],
        value:
          "remains" in missed.outcome
            ? missed.outcome.remains.value
            : null,
        expected: "A demand that the played motion meets",
        reason: `${reasonOf(missed.outcome)} It concerns ${missed.part ?? "the whole statement"} from ${missed.interval.start} s to ${missed.interval.end} s.`,
        fix: "Give it more time or a nearer aim, let the statements against it yield, or make it a wish.",
      }),
    ];
  });
}

function kindOf(outcome: IAutoMovieStagingOutcome): AutoMovieStagingFindingKind {
  if (outcome.type === "untested") return "uncalculated";
  return outcome.type === "undecided" ? "undecided" : "missed";
}

function reasonOf(outcome: IAutoMovieStagingOutcome): string {
  switch (outcome.type) {
    case "untested":
      return `It could not be tested, because this is missing: ${outcome.missing}.`;
    case "undecided":
      return "The allowed work did not decide it.";
    case "impossible":
      return `No motion meets it: ${outcome.reason} ${outcome.remains.value} ${outcome.remains.unit} are missing.`;
    case "met":
    case "nearest":
      return `The motion misses it by ${outcome.remains.value} ${outcome.remains.unit}.`;
  }
}
