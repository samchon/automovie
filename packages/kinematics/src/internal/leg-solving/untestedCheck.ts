import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import { statementInterval } from "../schedule-setting/statementInterval";
import type { ITimed } from "./ITimed";

/**
 * What is known of a movement that nobody could test: every statement that asks for something is open
 * over its whole time.
 */
export function untestedCheck({
  staging,
  schedule: { seconds },
}: Pick<
  ITimed,
  "staging" | "schedule"
>): AutoMovieKinematicsBaseChecking.IChecked {
  return {
    violations: [],
    holds: [],
    untested: staging.statements.flatMap(({ statement, address }, number) =>
      statement.type === "instant"
        ? []
        : [
            {
              of: { type: "statement", statement: address },
              interval: statementInterval(staging, seconds, number),
              missing: "a check of this movement",
            },
          ],
    ),
    spans: [],
    answers: { requirements: [], supports: [], clearances: [] },
  };
}
