import type {
  AutoMovieStagingFindingKind,
  IAutoMovieCompilerRegistry,
  IAutoMovieQuantity,
  IAutoMovieResolvedStaging,
  IAutoMovieStagingAnswer,
  IAutoMovieStagingOpponent,
  IAutoMovieStagingOutcome,
  IAutoMovieStagingReport,
} from "@automovie/interface";

import { AutoMovieKinematicsFindingPlacing } from "../../services/AutoMovieKinematicsFindingPlacing";
import { judgeAnswer } from "./judgeAnswer";
import { tellRound } from "./tellRound";
import { tellSamples } from "./tellSamples";

/**
 * Name everything that the played motion does not reach.
 *
 * It reads the report and no solve, because only the finished motion says what was reached.
 * Each statement, limit of a rig and pair of bodies is told once for each kind and unit of
 * its misses, where it is missed most, also when it holds in many passes or parts. What a
 * statement only prefers is told apart from what it states. A miss is an error by
 * {@link judgeAnswer}, also where something stronger held it back, and a warning for a wish alone.
 *
 * What nobody decided is a warning, and what nobody could test is told by whoever left it out.
 * Only a demand is an error for either, because one that nothing decided is no success.
 */
export function tellMissed(props: {
  readonly staging: IAutoMovieResolvedStaging;
  readonly report: IAutoMovieStagingReport;
}): readonly IFinding[] {
  const { staging, report } = props;
  const places: Map<string, IPlace> = new Map();
  const gather = (
    place: Omit<IPlace, "answers">,
    answers: readonly IAutoMovieStagingAnswer[],
  ): void => {
    const name: string = JSON.stringify([place.segments, place.subject]);
    if (!places.has(name)) places.set(name, { ...place, answers: [] });
    places.get(name)!.answers.push(...answers);
  };
  const missed = ({ outcome }: IAutoMovieStagingAnswer, demand: boolean): boolean =>
    outcome.type !== "met" && (demand || outcome.type !== "untested");
  let bodyIndex: Map<string, number> | undefined;
  const bodyNumber = (id: string): number => {
    if (!bodyIndex) {
      bodyIndex = new Map();
      for (const [index, body] of staging.bodies.entries())
        if (!bodyIndex.has(body.id)) bodyIndex.set(body.id, index);
    }
    return bodyIndex.get(id) ?? -1;
  };

  staging.statements.forEach(({ statement, address }, number) => {
    const isDemand: boolean = (statement.type === "goal" || statement.type === "condition") && statement.required === true;
    const row = report.statements[number];
    const answers = row?.answers.filter((answer) => missed(answer, isDemand));
    if (!answers?.length) return;
    const at: readonly (string | number)[] = AutoMovieKinematicsFindingPlacing.locateStatement(
      staging.staging.statements,
      address,
    );
    gather(
      {
        segments: isDemand ? [...at, "required"] : at,
        isDemand,
        isWish: row?.wish === true,
        subject: `The ${statement.type} ${address.path.join("/")}`,
      },
      answers,
    );
  });
  for (const { limit, answer } of report.limits) {
    if (!missed(answer, false)) continue;
    gather(
      {
        segments: ["bodies", bodyNumber(limit.body)],
        isDemand: false,
        isWish: false,
        subject: `The limit \`${limit.field}\` of ${limit.part}, ${limit.limit.value} ${limit.limit.unit},`,
      },
      [answer],
    );
  }
  for (const { a, b, answer } of report.pairs) {
    if (!missed(answer, false)) continue;
    gather(
      {
        segments: ["bodies", bodyNumber(a)],
        isDemand: false,
        isWish: false,
        subject: a === b ? `The distance between parts of ${a}` : `The distance between ${a} and ${b}`,
      },
      [answer],
    );
  }
  const roundFindings: readonly IFinding[] = report.rounds.map((round) => {
    const [first] = round.bodies;
    const body: number = first === undefined ? -1 : bodyNumber(first);
    return tellRound(round, body >= 0 ? ["bodies", body] : []);
  });
  return [...[...places.values()].flatMap(tellPlace), ...roundFindings, ...tellSamples(report)];
}

type IFinding = IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>;

/** What was missed at one place that the author can change. */
interface IPlace {
  readonly segments: readonly (string | number)[];

  /** Whether the author required it, so that an answer that is left open is an error as well. */
  readonly isDemand: boolean;

  /** Whether a miss of it is no fault. */
  readonly isWish: boolean;

  /** What was asked, as the subject of a sentence. */
  readonly subject: string;
  readonly answers: IAutoMovieStagingAnswer[];
}

/** One finding for each kind and unit of the misses at one place. */
function tellPlace(
  { segments, isDemand, isWish, subject, answers }: IPlace,
): readonly IFinding[] {
  const worst: Map<string, IAutoMovieStagingAnswer> = new Map();
  for (const answer of answers) {
    const name: string = `${kindOf(answer.outcome)}/${"remains" in answer.outcome ? answer.outcome.remains.unit : ""}/${answer.wish === true}`;
    const before: IAutoMovieStagingAnswer | undefined = worst.get(name);
    if (before === undefined || missOf(answer.outcome) > missOf(before.outcome) ||
      (missOf(answer.outcome) === Infinity && missOf(before.outcome) === Infinity &&
        frictionExcess(answer.outcome) > frictionExcess(before.outcome)))
      worst.set(name, answer);
  }
  return Array.from(worst.values(), (answer) => {
    const { outcome, part, interval, worst: second } = answer;
    return AutoMovieKinematicsFindingPlacing.write({
      kind: kindOf(outcome),
      severity: isDemand || judgeAnswer(answer, isWish) === "failed" ? "error" : "warning",
      segments,
      value: "remains" in outcome && !isEndless(outcome.remains) ? outcome.remains.value : null,
      expected: isWish || answer.wish === true ? "A wish that the played motion reaches" : "What has to hold in the played motion",
      reason: [
        `${subject} ${reasonOf(outcome)}`,
        `This concerns ${part ?? "the whole"} from ${interval.start} s to ${interval.end} s${second === null ? "" : `, most at ${second} s`}.`,
        ...againstOf(outcome),
      ].join(" "),
      fix: outcome.type === "untested"
        ? "State what is missing."
        : isDemand
          ? "Give it more time or a nearer aim, let the statements against it yield, or make it a wish."
          : "Give it more time or a nearer aim, or let what stands against it yield.",
    });
  });
}

function kindOf(
  outcome: IAutoMovieStagingOutcome,
): AutoMovieStagingFindingKind {
  if (outcome.type === "untested") return "uncalculated";
  return outcome.type === "undecided" ? "undecided" : "missed";
}

/**
 * Whether no amount would do, as where no contact can bear the bodies at all. Such a size
 * is no number that an author could work with or that a record could hold.
 */
function isEndless({ value }: IAutoMovieQuantity): boolean {
  return Math.abs(value) === Infinity;
}

/** The size of a miss, for answers in one unit. */
function missOf(outcome: IAutoMovieStagingOutcome): number {
  return "remains" in outcome ? Math.abs(outcome.remains.value) : 0;
}

// A failed support has no finite distance. Its reported friction deficit
// still distinguishes loads without changing the physical judgement.
function frictionExcess(outcome: IAutoMovieStagingOutcome): number {
  let worst = 0;
  if ("against" in outcome)
    for (const one of outcome.against)
      if (one.type === "limit" && one.field === "friction")
        worst = Math.max(worst, one.asked ? one.asked.value - one.limit.value : Infinity);
  return worst;
}

function reasonOf(outcome: IAutoMovieStagingOutcome): string {
  switch (outcome.type) {
    case "untested":
      return `could not be tested, because this is missing: ${outcome.missing}.`;
    case "undecided":
      return `was not decided: ${outcome.reason}`;
    case "impossible":
      return `cannot be met by any motion: ${outcome.reason} ${isEndless(outcome.remains)
        ? "No amount would do."
        : `${outcome.remains.value} ${outcome.remains.unit} are missing.`}`;
    case "met":
    case "nearest":
      return isEndless(outcome.remains)
        ? "is missed, and no amount would do."
        : `is missed by ${outcome.remains.value} ${outcome.remains.unit}.`;
  }
}

/** What held it back, when the report names it. */
function againstOf(outcome: IAutoMovieStagingOutcome): readonly string[] {
  if (!("against" in outcome) || outcome.against.length === 0) return [];
  const names: ReadonlySet<string> = new Set(outcome.against.map(nameOf));
  return [`Against it stands ${[...names].join(", ")}.`];
}

function nameOf(opponent: IAutoMovieStagingOpponent): string {
  return opponent.type === "statement"
    ? `the statement ${opponent.statement.path.join("/")}`
    : `the limit \`${opponent.field}\` of ${opponent.part} of ${opponent.body}${opponent.asked === undefined
      ? ""
      : `, ${opponent.limit.value} ${opponent.limit.unit} where at least ${opponent.asked.value} ${opponent.asked.unit} is asked`}`;
}
