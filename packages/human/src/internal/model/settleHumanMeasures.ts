import type { IAutoMovieHumanError } from "@automovie/interface";

import { HUMAN_PARAMETER_FIELDS } from "../parameter-resolution/HUMAN_PARAMETER_FIELDS";
import type { IHumanParameterRule } from "../parameter-resolution/IHumanParameterRule";
import { humanParameterDomain } from "../parameter-resolution/humanParameterDomain";
import { humanParameterError } from "../parameter-resolution/humanParameterError";
import type { IHumanMeasureLaw } from "./IHumanMeasureLaw";

/**
 * Let measures that exclude each other give way until every law can build its
 * part of the person.
 *
 * One measure moves by the smallest distance that ends the contradiction. A measure that the person could have left out moves before one
 * that every person states. Where no single measure ends it, all measures of the
 * law move together toward what the surveys predict, by the smallest share that
 * does, and those without a prediction are left out.
 *
 * Measures that agree are returned as they came. A contradiction that even the
 * predicted measures have stays, and the law that builds the part refuses it.
 *
 * @param given Measures that their fields admit.
 * @param laws Laws in the order in which one builds on the other.
 * @param predict Measures of a person of whom only the sex and the stature are known.
 * @returns The measures to draw, with a warning for each one that differs.
 */
export function settleHumanMeasures<Measures extends object>(
  given: Measures,
  laws: readonly IHumanMeasureLaw<Measures>[],
  predict: (measures: Measures) => object,
): { readonly measures: Measures; readonly findings: IAutoMovieHumanError[] } {
  const reasons: Map<string, { readonly path: readonly string[]; readonly reason: string }> = new Map();
  let settled: Measures = given;
  // A later law may move a shared input (for example inseam). Revisit
  // only affected predecessors, keeping the inputs just settled fixed.
  // Each such repair fixes at least one more field for this chain.
  const pending = new Set<number>();
  const fixed = new Set<string>();
  let next = 0;
  while (next < laws.length || pending.size) {
    const revisit = pending.values().next().value;
    if (revisit === undefined) fixed.clear();
    else pending.delete(revisit);
    const index = revisit ?? next++;
    const law = laws[index]!;
    const first: string | null = law.judge(settled);
    if (first === null) continue;
    const asked: Measures = settled;
    const fields = law.fields.flatMap((path) => fieldsOf(asked, path))
      .filter(({ path }) => !fixed.has(path.join(".")));
    if (fields.length === 0) continue;
    // A law names one contradiction at a time. Ending it may show the next one.
    const seen: Set<string> = new Set();
    let reason: string | null = first;
    while (reason !== null && !seen.has(reason)) {
      seen.add(reason);
      // A second search can admit a different refusal. Do not evaluate
      // the same single-field trial twice to find out which one it was.
      const trials = new Map<IField, Map<number, string | null>>();
      let progress = false;
      const judge = (field: IField, value: number): string | null => {
        let values = trials.get(field);
        if (!values) trials.set(field, values = new Map());
        const known = values.get(value);
        if (known !== undefined) return known;
        const verdict = law.judge(write(settled, field.path, value));
        values.set(value, verdict);
        if (verdict !== null && !seen.has(verdict)) progress = true;
        return verdict;
      };
      const moved: Measures | null =
        move(settled, fields, (field, value) => judge(field, value) === null) ??
        (progress ? move(settled, fields, (field, value) => {
          const verdict = judge(field, value);
          return verdict === null || !seen.has(verdict);
        }) : null);
      if (moved === null) break;
      const field = fields.find(({ path }) => read(settled, path) !== read(moved, path))!;
      reason = judge(field, read(moved, field.path)!);
      settled = moved;
    }
    if (reason !== null) settled = blend(asked, fields, predict(asked), law);
    for (const { path } of fields)
      if (read(settled, path) !== read(asked, path)) {
        reasons.set(path.join("."), { path, reason: first });
        fixed.add(path.join("."));
        for (let i = 0; i < next; ++i)
          if (i !== index && laws[i]!.fields.some((group) =>
            group.every((key, j) => key === path[j]))) pending.add(i);
      }
  }
  const findings: IAutoMovieHumanError[] = [];
  for (const [name, { path, reason }] of reasons) {
    const asked: number = read(given, path)!;
    const drawn: number | undefined = read(settled, path);
    if (asked === drawn) continue;
    findings.push({
      ...humanParameterError("constraint", `$.${name}`,
        drawn === undefined ? "a measure that agrees with the others" : `${drawn}, or a measure that agrees with the others`,
        `${reason.replace(/\.$/u, "")}. The person is drawn ${drawn === undefined ? "without this measure" : `with ${drawn} in place of ${asked}`}.`,
        asked),
      severity: "warning",
    });
  }
  return { measures: settled, findings };
}

/** The first step away from an asked measure, as a share of the greatest measure of its law. */
const FIRST_STEP: number = 1 / 16384;

/** How much longer each next step is. */
const GROWTH: number = 1.25;

/** Iteration cap for halvings between the last refused measure and the first admitted one. */
const HALVINGS: number = 30;

/** Millimetre tolerance at which single-measure bisection stops. */
const MOVE_TOLERANCE: number = 1e-4;

/** Millimetre tolerance at which multi-measure blend bisection stops (tenth of 0.1 mm skin accuracy). */
const BLEND_TOLERANCE: number = 0.01;

/** Steps from the asked measures of a law to the predicted ones. */
const SHARES: number = 32;

/** One number that the person states. */
interface IField {
  readonly path: readonly string[];
  readonly optional: boolean;
  readonly span: number | undefined;
  readonly admits: (value: number) => boolean;
}

/** The stated numbers at or under a path that their field admits. */
function fieldsOf(measures: object, path: readonly string[]): IField[] {
  let fields: Readonly<Record<string, IHumanParameterRule>> = HUMAN_PARAMETER_FIELDS;
  let rule: IHumanParameterRule | undefined;
  for (const key of path) {
    rule = fields[key];
    fields = rule?.type === "group" ? rule.fields : {};
  }
  if (rule?.type === "group")
    return Object.keys(fields).flatMap((key) => fieldsOf(measures, [...path, key]));
  if (rule?.type !== "range" && rule?.type !== "measure") return [];
  const value: number | undefined = read(measures, path);
  const { admits }: ReturnType<typeof humanParameterDomain> = humanParameterDomain(
    rule,
  );
  const span: number | undefined =
    rule.type === "range" && rule.max - rule.min < Number.MAX_SAFE_INTEGER
      ? rule.max - rule.min
      : undefined;
  return value !== undefined && admits(value)
    ? [{ path, optional: rule.optional === true, span, admits }]
    : [];
}

/** Move the one measure that ends a contradiction by the smallest share of its own scale, at most by the greatest measure of the law. */
function move<Measures extends object>(
  measures: Measures, fields: readonly IField[], accepts: (
    field: IField, value: number,
  ) => boolean,
): Measures | null {
  const lawSpan: number = Math.max(
    1,
    ...fields.map(({ path }): number => Math.abs(read(measures, path) ?? 0)),
  );
  for (const optional of [true, false]) {
    let best: Measures | null = null;
    let nearest: number = Infinity;
    for (const field of fields) {
      if (field.optional !== optional) continue;
      const asked: number | undefined = read(measures, field.path);
      if (asked === undefined) continue;
      const fieldSpan: number = field.span ??
        (Math.abs(asked) > 0 ? Math.abs(asked) : lawSpan);
      const limit: number = Math.max(1, lawSpan / fieldSpan);
      for (const sign of [-1, 1]) {
        let refused: number = asked;
        // A better move can lie between the last refusal and the current
        // winner even when the next geometric step would overshoot both.
        const end: number = Math.min(nearest, limit);
        for (let share: number = FIRST_STEP;; share *= GROWTH) {
          const value: number = asked + sign * Math.min(share, end) * fieldSpan;
          if (!field.admits(value)) break;
          if (!accepts(field, value)) {
            if (share >= end) break;
            refused = value;
            continue;
          }
          const drawn: number = approach(
            refused,
            value,
            (trial) => accepts(field, trial),
            Math.min(MOVE_TOLERANCE, fieldSpan * 1e-6),
          );
          const distance: number = Math.abs(drawn - asked) / fieldSpan;
          if (distance < nearest) {
            nearest = distance;
            best = write(measures, field.path, drawn);
          }
          break;
        }
      }
    }
    if (best !== null) return best;
  }
  return null;
}

/** Carry all measures of a law toward the predicted ones until the law can build its part. */
function blend<Measures extends object>(
  measures: Measures, fields: readonly IField[], predicted: object, law: IHumanMeasureLaw<Measures>,
): Measures {
  const at = (share: number): Measures => fields.reduce(
    (next: Measures, { path, optional }: IField): Measures => {
      const asked: number = read(measures, path)!;
      const expected: number | undefined = read(predicted, path);
      if (expected === undefined)
        return optional ? write(next, path, undefined) : next;
      return write(next, path, asked + share * (expected - asked));
    },
    measures,
  );
  let maxDelta: number = 1;
  for (const { path } of fields) {
    const expected: number | undefined = read(predicted, path);
    if (expected !== undefined)
      maxDelta = Math.max(maxDelta, Math.abs(expected - read(measures, path)!));
  }
  const shareTolerance: number = BLEND_TOLERANCE / maxDelta;
  const start = at(0);
  const omitted = fields.some(({ path }) => read(start, path) === undefined);
  if (omitted && law.judge(start) === null) return start;
  if (!omitted && fields.every(({ path }) => read(predicted, path) === read(measures, path)))
    return measures;
  for (let step: number = 1; step <= SHARES; step++)
    if (law.judge(at(step / SHARES)) === null)
      return at(approach(
        (step - 1) / SHARES,
        step / SHARES,
        (share) => law.judge(at(share)) === null,
        shareTolerance,
      ));
  // A bounded admissible interval can lie wholly between the coarse
  // samples. Probe the interior before leaving the original refusal.
  for (let step = 0; step < SHARES; ++step) {
    const middle = (step + 0.5) / SHARES;
    if (law.judge(at(middle)) === null)
      return at(approach(step / SHARES, middle, (share) => law.judge(at(share)) === null, shareTolerance));
  }
  return measures;
}

/** The admitted value next to the refused one, stopped once within tolerance. */
function approach(
  refused: number,
  admitted: number,
  accepts: (value: number) => boolean,
  tolerance: number,
): number {
  let low: number = refused;
  let high: number = admitted;
  for (let i: number = 0; i < HALVINGS && Math.abs(high - low) > tolerance; i++) {
    const middle: number = (low + high) / 2;
    if (middle === low || middle === high) break;
    if (accepts(middle)) high = middle;
    else low = middle;
  }
  return high;
}

/** The number at a path, or `undefined` where the person states none. */
function read(measures: object, path: readonly string[]): number | undefined {
  let value: unknown = measures;
  for (const key of path)
    value =
    (value as Readonly<Record<string, unknown>> | undefined)?.[key];
  return value as number | undefined;
}

/** The same measures with one number replaced or left out. */
function write<Measures extends object>(
  measures: Measures,
  path: readonly string[],
  value: number | undefined,
): Measures {
  const [key, ...rest]: readonly string[] = path;
  const group: Readonly<Record<string, unknown>> = measures as Readonly<Record<string, unknown>>;
  if (rest.length)
    return { ...group, [key!]: write(group[key!] as object, rest, value) } as Measures;
  if (value !== undefined) return { ...group, [key!]: value } as Measures;
  return Object.fromEntries(
    Object.entries(group).filter(([name]) => name !== key),
  ) as Measures;
}
