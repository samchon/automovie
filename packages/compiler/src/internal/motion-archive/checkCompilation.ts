import type {
  AutoMovieStagingReportPart,
  IAutoMovieStagingCompilation,
  IAutoMovieStagingResult,
} from "@automovie/interface";
import { AutoMovieKinematicsMotionChecking } from "@automovie/kinematics";

import { refuseStored } from "./refuseStored";

/**
 * Test that the motion is whole and that the report belongs to it and obeys the
 * external staging-report archive grammar.
 *
 * All faults come together. The path of a fault of the motion begins in the motion,
 * and that of a report begins with `report`.
 */
export function checkCompilation(
  compilation: IAutoMovieStagingCompilation,
  producer: string,
): IAutoMovieStagingResult<IAutoMovieStagingCompilation> {
  if (!isObject(compilation))
    return refuseStored({
      producer,
      kind: "damaged",
      segments: [],
      value: null,
      expected: "A compiled staging with motion and report",
      reason: "No compilation object was given.",
      fix: "Pass the compilation returned by staging.compile.",
    });

  const { motion, report } = compilation;
  const errors: ReturnType<typeof refuseStored>["errors"][number][] = [];
  const damaged = (
    segments: readonly (string | number)[],
    value: unknown,
    expected: string,
    reason: string,
  ): void => {
    errors.push(
      ...refuseStored({
        producer,
        kind: "damaged",
        segments,
        value: isScalar(value) ? value : null,
        expected,
        reason,
        fix: "Give an undamaged motion and report of one compilation.",
      }).errors,
    );
  };

  const hasMotion: boolean = isObject(motion);
  if (!hasMotion) {
    damaged(["motion"], motion, "A staged motion", "The compilation has no motion.");
  } else if (!isInterval(motion.interval)) {
    damaged(
      ["motion", "interval"],
      motion.interval,
      "A finite motion interval { start, end }",
      "The motion is missing a valid interval.",
    );
  } else {
    try {
      const checked = AutoMovieKinematicsMotionChecking.check({ motion });
      if (!checked.success) errors.push(...checked.errors);
    } catch (error) {
      if (!(error instanceof TypeError || error instanceof RangeError)) throw error;
      damaged(
        ["motion"],
        null,
        "A structurally valid staged motion",
        `The motion could not be checked: ${error.message}.`,
      );
    }
  }

  if (!isObject(report)) {
    damaged(["report"], report, "A staging report", "The compilation has no report.");
  } else {
    validateReport(report as unknown as Record<string, unknown>, hasMotion ? motion : null, damaged);
  }

  return errors.length
    ? { success: false, value: null, errors }
    : { success: true, value: compilation };
}

type Damaged = (
  segments: readonly (string | number)[],
  value: unknown,
  expected: string,
  reason: string,
) => void;

const OUTCOME_TYPES: ReadonlySet<string> = new Set([
  "met",
  "impossible",
  "nearest",
  "undecided",
  "untested",
]);

const ROUND_WORKS: ReadonlySet<string> = new Set([
  "seconds",
  "duration",
  "meeting",
  "momentum",
  "clearance",
  "load",
  "refinement",
  "comfort",
]);

const REPORT_PARTS: Readonly<Record<AutoMovieStagingReportPart, true>> = {
  near: true,
  effort: true,
  comfort: true,
  corrections: true,
  removed: true,
};

function isObject(value: unknown): value is Record<string, unknown> {
  return value !== null && value !== undefined && typeof value === "object" && !Array.isArray(value);
}

function isScalar(value: unknown): value is string | number | boolean | null {
  return value === null || typeof value === "string" || typeof value === "number" || typeof value === "boolean";
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && value > -Infinity && value < Infinity;
}

function isInterval(value: unknown): boolean {
  return isObject(value) && isFiniteNumber(value.start) && isFiniteNumber(value.end);
}

function isQuantity(value: unknown): boolean {
  return isObject(value) && typeof value.value === "number" && value.value >= -Infinity && value.value <= Infinity && typeof value.unit === "string";
}

function isAddress(value: unknown): boolean {
  return (
    isObject(value) &&
    Array.isArray(value.path) &&
    value.path.every((segment) => typeof segment === "string") &&
    Array.isArray(value.passes) &&
    value.passes.every((pass) => typeof pass === "number")
  );
}

function validateReport(
  report: Record<string, unknown>,
  motion: IAutoMovieStagingCompilation["motion"] | null,
  damaged: Damaged,
): void {
  if (report.type !== "staging-report")
    damaged(["report", "type"], report.type, '"staging-report"', "The report is missing its staging-report tag.");

  if (typeof report.motion !== "string")
    damaged(["report", "motion"], report.motion, "A motion digest string", "The report is missing its motion digest.");
  else if (motion !== null && report.motion !== motion.digest)
    damaged(["report", "motion"], report.motion, `The motion's own ${motion.digest}`, "The report belongs to another motion than the motion beside it.");

  if (typeof report.staging !== "string")
    damaged(["report", "staging"], report.staging, "A staging id string", "The report is missing its staging id.");
  else if (motion !== null && report.staging !== motion.staging)
    damaged(["report", "staging"], report.staging, `The motion's own ${motion.staging}`, "The report belongs to another staging than the motion beside it.");

  if (!Array.isArray(report.asked))
    damaged(["report", "asked"], report.asked, "An array of requested report parts", "The report is missing its asked list.");
  else {
    for (let i: number = 0; i < report.asked.length; ++i) {
      const part: unknown = report.asked[i];
      if (typeof part !== "string")
        damaged(["report", "asked", i], part, "A report part name", "An asked report part must be a string.");
      else if (!Object.hasOwn(REPORT_PARTS, part))
        damaged(["report", "asked", i], part, Object.keys(REPORT_PARTS).join(", "), "The requested report part is unknown.");
    }
  }

  for (const section of ["corrections", "comfort"] as const) {
    const entries: unknown = report[section];
    if (entries === null) continue;
    if (!Array.isArray(entries)) {
      const expected: string = section === "corrections" ? "null or an array of corrections" : "null or an array of comfort entries";
      damaged(["report", section], entries, expected, `The report ${section} field must be null or an array.`);
      continue;
    }
    for (let i: number = 0; i < entries.length; ++i) {
      const entry: unknown = entries[i];
      const at: readonly (string | number)[] = ["report", section, i];
      if (!isObject(entry)) {
        damaged(at, entry, "A report entry", `Each entry in ${section} must be an object.`);
        continue;
      }
      if (typeof entry.body !== "string")
        damaged([...at, "body"], entry.body, "A body id", "The report entry is missing its body id.");
      if (section === "corrections") validateCorrection(entry, at, damaged);
      else {
        validateComfort(entry.played, [...at, "played"], damaged);
        if (entry.laid !== null) validateComfort(entry.laid, [...at, "laid"], damaged);
      }
    }
  }

  if (!Array.isArray(report.statements)) {
    damaged(["report", "statements"], report.statements, "An array of statement reports", "The report is missing its statements list.");
  } else {
    for (let i: number = 0; i < report.statements.length; ++i)
      validateStatement(report.statements[i], ["report", "statements", i], damaged);
  }

  if (!Array.isArray(report.limits)) {
    damaged(["report", "limits"], report.limits, "An array of limit reports", "The report is missing its limits list.");
  } else {
    for (let i: number = 0; i < report.limits.length; ++i)
      validateLimit(report.limits[i], ["report", "limits", i], damaged);
  }

  if (!Array.isArray(report.pairs)) {
    damaged(["report", "pairs"], report.pairs, "An array of pair reports", "The report is missing its pairs list.");
  } else {
    for (let i: number = 0; i < report.pairs.length; ++i)
      validatePair(report.pairs[i], ["report", "pairs", i], damaged);
  }

  if (!Array.isArray(report.rounds)) {
    damaged(["report", "rounds"], report.rounds, "An array of exhausted rounds", "The report is missing its rounds list.");
  } else {
    for (let i: number = 0; i < report.rounds.length; ++i)
      validateRound(report.rounds[i], ["report", "rounds", i], damaged);
  }
}

function validateCoordinate(
  value: unknown,
  at: readonly (string | number)[],
  damaged: Damaged,
): void {
  if (!isObject(value)) {
    damaged(at, value, "A rig coordinate", "The report entry is missing its coordinate.");
    return;
  }
  if (typeof value.of !== "string")
    damaged([...at, "of"], value.of, "A coordinate owner id", "The coordinate is missing its owner.");
  if (value.axis !== undefined && typeof value.axis !== "string")
    damaged([...at, "axis"], value.axis, "An axis id", "The coordinate axis must be named.");
}

function validateCorrection(
  entry: Record<string, unknown>,
  at: readonly (string | number)[],
  damaged: Damaged,
): void {
  if (entry.coordinate !== null) validateCoordinate(entry.coordinate, [...at, "coordinate"], damaged);
  if (!isInterval(entry.interval))
    damaged([...at, "interval"], entry.interval, "A motion interval", "The correction has a damaged interval.");
  if (!isQuantity(entry.most))
    damaged([...at, "most"], entry.most, "A quantity", "The greatest correction needs a value and a unit.");
  if (entry.turn !== null && typeof entry.turn !== "number")
    damaged([...at, "turn"], entry.turn, "Degrees or null", "The greatest turn is invalid.");
  if (typeof entry.worst !== "number")
    damaged([...at, "worst"], entry.worst, "A time in seconds", "The correction is missing its peak time.");
  if (!Array.isArray(entry.for)) {
    damaged([...at, "for"], entry.for, "An array of opponents", "The correction is missing its causes.");
    return;
  }
  for (let i: number = 0; i < entry.for.length; ++i) {
    const cause: unknown = entry.for[i];
    const path: readonly (string | number)[] = [...at, "for", i];
    if (!isObject(cause))
      damaged(path, cause, "A statement or limit", "The correction has a damaged cause.");
    else if (cause.type === "statement") {
      if (!isAddress(cause.statement))
        damaged([...path, "statement"], cause.statement, "A statement address", "The correction has a damaged statement address.");
    } else if (cause.type === "limit") {
      for (const key of ["body", "part", "field"])
        if (typeof cause[key] !== "string")
          damaged([...path, key], cause[key], "A name", `The limit is missing its ${key}.`);
      if (!isQuantity(cause.limit))
        damaged([...path, "limit"], cause.limit, "A quantity", "The limit needs a value and a unit.");
    } else
      damaged([...path, "type"], cause.type, "statement or limit", "The correction has an unknown cause.");
  }
}

function validateComfort(
  value: unknown,
  at: readonly (string | number)[],
  damaged: Damaged,
): void {
  if (!isObject(value)) {
    damaged(at, value, "A comfort value", "The report is missing a comfort value.");
    return;
  }
  for (const key of ["mean", "most", "at", "change"])
    if (typeof value[key] !== "number")
      damaged([...at, key], value[key], "A number", `The comfort field ${key} must be a number.`);
  validateCoordinate(value.coordinate, [...at, "coordinate"], damaged);
}

function validateStatement(
  entry: unknown,
  at: readonly (string | number)[],
  damaged: Damaged,
): void {
  if (!isObject(entry)) {
    damaged(at, entry, "A statement report object", "A statement report entry must be an object.");
    return;
  }
  if (!isAddress(entry.statement))
    damaged([...at, "statement"], entry.statement, "A statement address", "A statement report entry has a damaged statement address.");
  if (entry.wish !== undefined && entry.wish !== true)
    damaged([...at, "wish"], entry.wish, "true or undefined", "A statement wish flag must be true when present.");
  if (!Array.isArray(entry.answers)) {
    damaged([...at, "answers"], entry.answers, "An array of answers", "A statement report entry is missing its answers list.");
  } else {
    for (let j: number = 0; j < entry.answers.length; ++j)
      validateAnswer(entry.answers[j], [...at, "answers", j], damaged);
  }
  if (!Array.isArray(entry.unread) || !entry.unread.every((name) => typeof name === "string"))
    damaged([...at, "unread"], entry.unread, "An array of unread field names", "A statement report entry is missing a valid unread list.");
  if (!Array.isArray(entry.assumed))
    damaged([...at, "assumed"], entry.assumed, "An array of assumed fields", "A statement report entry is missing its assumed list.");
  if (entry.removed !== null && typeof entry.removed !== "number")
    damaged([...at, "removed"], entry.removed, "null or a number", "A statement report removed share must be null or a number.");
}

function validateLimit(
  entry: unknown,
  at: readonly (string | number)[],
  damaged: Damaged,
): void {
  if (!isObject(entry)) {
    damaged(at, entry, "A limit report object", "A limit report entry must be an object.");
    return;
  }
  if (!isObject(entry.limit))
    damaged([...at, "limit"], entry.limit, "A limit descriptor object", "A limit report entry is missing its limit descriptor.");
  validateAnswer(entry.answer, [...at, "answer"], damaged);
}

function validatePair(
  entry: unknown,
  at: readonly (string | number)[],
  damaged: Damaged,
): void {
  if (!isObject(entry)) {
    damaged(at, entry, "A pair report object", "A pair report entry must be an object.");
    return;
  }
  if (typeof entry.a !== "string")
    damaged([...at, "a"], entry.a, "A body id string", "A pair report entry is missing body id a.");
  if (typeof entry.b !== "string")
    damaged([...at, "b"], entry.b, "A body id string", "A pair report entry is missing body id b.");
  if (entry.meeting !== null && !isAddress(entry.meeting))
    damaged([...at, "meeting"], entry.meeting, "null or a statement address", "A pair report meeting must be null or a statement address.");
  if (entry.least !== null && !isQuantity(entry.least))
    damaged([...at, "least"], entry.least, "null or a quantity", "A pair report least distance must be null or a quantity.");
  validateAnswer(entry.answer, [...at, "answer"], damaged);
}

function validateRound(
  entry: unknown,
  at: readonly (string | number)[],
  damaged: Damaged,
): void {
  if (!isObject(entry)) {
    damaged(at, entry, "An exhausted round object", "A round report entry must be an object.");
    return;
  }
  if (typeof entry.work !== "string" || !ROUND_WORKS.has(entry.work))
    damaged([...at, "work"], entry.work, "A valid round work kind", "A round report entry has an unknown work kind.");
  if (
    !Array.isArray(entry.bodies) ||
    entry.bodies.length === 0 ||
    !entry.bodies.every((body) => typeof body === "string")
  )
    damaged([...at, "bodies"], entry.bodies, "A non-empty array of body ids", "A round report entry must name at least one body id.");
  if (!isInterval(entry.interval))
    damaged([...at, "interval"], entry.interval, "A finite interval", "A round report entry has a damaged interval.");
  if (!isFiniteNumber(entry.rounds) || entry.rounds < 0)
    damaged([...at, "rounds"], entry.rounds, "A non-negative round count", "A round report entry has an invalid round count.");
  if (!isQuantity(entry.remains))
    damaged([...at, "remains"], entry.remains, "A quantity", "A round report entry has a damaged remains quantity.");
}

function validateAnswer(
  answer: unknown,
  at: readonly (string | number)[],
  damaged: Damaged,
): void {
  if (!isObject(answer)) {
    damaged(at, answer, "An answer object", "A report answer must be an object.");
    return;
  }
  if (!isInterval(answer.interval))
    damaged([...at, "interval"], answer.interval, "A finite interval", "A report answer has a damaged interval.");
  if (answer.part !== null && typeof answer.part !== "string")
    damaged([...at, "part"], answer.part, "null or a part string", "A report answer part must be null or a string.");
  if (answer.wish !== undefined && answer.wish !== true)
    damaged([...at, "wish"], answer.wish, "true or undefined", "A report answer wish flag must be true when present.");
  if (answer.worst !== null && !isFiniteNumber(answer.worst))
    damaged([...at, "worst"], answer.worst, "null or a finite second", "A report answer worst second must be null or a finite number.");
  const { outcome } = answer;
  if (!isObject(outcome) || typeof outcome.type !== "string" || !OUTCOME_TYPES.has(outcome.type)) {
    damaged(
      [...at, "outcome", "type"],
      isObject(outcome) ? outcome.type : outcome,
      "One of met, impossible, nearest, undecided, untested",
      "A report answer outcome has an unknown or missing type.",
    );
    return;
  }
  switch (outcome.type) {
    case "met":
      if (!isQuantity(outcome.remains))
        damaged([...at, "outcome", "remains"], outcome.remains, "A quantity", "A met outcome is missing its remains quantity.");
      break;
    case "impossible":
      if (typeof outcome.reason !== "string")
        damaged([...at, "outcome", "reason"], outcome.reason, "A reason string", "An impossible outcome is missing its reason.");
      if (!isQuantity(outcome.remains))
        damaged([...at, "outcome", "remains"], outcome.remains, "A quantity", "An impossible outcome is missing its remains quantity.");
      break;
    case "nearest":
      if (!isQuantity(outcome.remains))
        damaged([...at, "outcome", "remains"], outcome.remains, "A quantity", "A nearest outcome is missing its remains quantity.");
      if (!Array.isArray(outcome.against))
        damaged([...at, "outcome", "against"], outcome.against, "An array of opponents", "A nearest outcome is missing its against list.");
      break;
    case "undecided":
      if (typeof outcome.reason !== "string")
        damaged([...at, "outcome", "reason"], outcome.reason, "A reason string", "An undecided outcome is missing its reason.");
      break;
    case "untested":
      if (typeof outcome.missing !== "string")
        damaged([...at, "outcome", "missing"], outcome.missing, "A missing-field string", "An untested outcome is missing its missing description.");
      break;
  }
}
