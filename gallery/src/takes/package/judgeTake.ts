import type {
  IAutoMovieStagingAddress,
  IAutoMovieStagingAnswer,
  IAutoMovieStagingCompilation,
  IAutoMovieStagingOpponent,
  IAutoMovieStagingStatement,
} from "@automovie/interface";

import type { IStagedComposition } from "../../playground/structures/IStagedComposition";
import type { ITakeVerdict } from "../structures/ITakeVerdict";
import { findStatement } from "./findStatement";

/**
 * Judge a compiled staging by its report.
 *
 * It is the only place of the gallery that decides, and it knows neither scenes nor bodies:
 * a person, an animal, a machine and a crate are judged by one rule. A scene that expects
 * more says so in conditions among its statements.
 *
 * A demand that was missed fails the take, and one that nothing decided leaves it unverified.
 * A wish that gave way to something stronger is a note, and so is a miss for which nothing but
 * a manner stands, because a scene may want a clumsy body. A manner never excuses a miss
 * against which something else stands too. A miss that the composition announces is a note as well.
 */
export function judgeTake(
  { statements, misses = [], compilation: { motion, report } }: Pick<IStagedComposition, "misses"> & {
    readonly statements: readonly IAutoMovieStagingStatement[];
    readonly compilation: IAutoMovieStagingCompilation;
  },
): ITakeVerdict {
  const findings: ITakeVerdict.IFinding[] = [];

  function answered(
    subject: string,
    isDemand: boolean,
    { interval, part, outcome, worst }: IAutoMovieStagingAnswer,
  ): void {
    if (outcome.type === "met") return;
    const isOpen: boolean = outcome.type === "untested" || outcome.type === "undecided";
    const against: readonly IAutoMovieStagingOpponent[] = "against" in outcome ? outcome.against : [];
    const isMeant: boolean = against.length > 0 && against.every(isManner);
    findings.push({
      level: !isDemand || isMeant ? "note" : isOpen ? "unverified" : "failed",
      subject: part === null ? subject : `${subject}, ${part}`,
      interval,
      worst,
      remains: "remains" in outcome ? outcome.remains : null,
      against: against.map(nameOf),
      reason: outcome.type === "untested"
        ? `It was not tested, because this is missing: ${outcome.missing}.`
        : outcome.type === "nearest"
          ? "It was missed, and this is the nearest that was found."
          : outcome.reason,
    });
  }

  function tell(
    level: ITakeVerdict.IFinding["level"],
    subject: string,
    reason: string,
    more: Partial<Pick<ITakeVerdict.IFinding, "interval" | "worst" | "remains">> = {},
  ): void {
    findings.push({
      level, subject, reason, interval: motion.interval, worst: null, remains: null, against: [], ...more,
    });
  }

  function isManner(opponent: IAutoMovieStagingOpponent): boolean {
    return opponent.type === "statement" &&
      findStatement(statements, opponent.statement.path)?.statement.type === "manner";
  }

  for (const { statement, answers, unread, assumed, removed } of report.statements) {
    const subject: string = nameOf({ type: "statement", statement });
    const written: IAutoMovieStagingStatement | undefined =
      findStatement(statements, statement.path)?.statement;
    for (const answer of answers) answered(subject, demands(written) && !misses.includes(statement.path.join("/")), answer);
    if (unread.length > 0)
      tell("unverified", subject, `Nothing read ${unread.join(", ")}.`);
    for (const { type, ...values } of assumed)
      tell("note", subject, `The compiler assumed "${type}": ${JSON.stringify(values)}.`,
        "second" in values ? { worst: values.second } : {});
    if (removed !== null && removed > 0)
      tell("note", subject, "A share of the addition was taken away for something stronger.",
        { remains: { value: removed, unit: "share" } });
  }
  for (const { statement, second } of motion.instants)
    if (second === null)
      tell("failed", nameOf({ type: "statement", statement }), "This moment never came, or it lies behind the end.");
  for (const { limit, answer } of report.limits) answered(nameOf(limit), true, answer);
  for (const { a, b, answer } of report.pairs)
    answered(a === b ? `parts of ${a} against each other` : `${a} and ${b}`, true, answer);
  for (const { work, bodies, interval, rounds, remains } of report.rounds)
    tell("note", bodies.join(", "), `The work "${work}" still changed the motion after ${rounds} rounds.`, { interval, remains });

  return {
    outcome: (["failed", "unverified"] as const).find((level) =>
      findings.some((finding) => finding.level === level)) ?? "passed",
    findings,
  };
}

/** Whether a take without this fails. A statement that no author wrote is a contact, which does. */
function demands(statement: IAutoMovieStagingStatement | undefined): boolean {
  switch (statement?.type) {
    case "goal":
      return statement.required === true;
    case "instant":
      // Only that it comes is demanded. Its duration is a wish.
    case "base":
    case "keys":
    case "addition":
    case "manner":
      return false;
    default:
      return true;
  }
}

function nameOf(opponent: IAutoMovieStagingOpponent): string {
  if (opponent.type === "limit")
    return `${opponent.field} of ${opponent.part} of ${opponent.body}`;
  const { path, passes }: IAutoMovieStagingAddress = opponent.statement;
  return path.join("/") + (passes.length > 0 ? `#${passes.join(".")}` : "");
}
