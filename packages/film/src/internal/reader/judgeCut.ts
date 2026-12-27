import { AutoMovieGeometryText } from "@automovie/geometry";
import type {
  IAutoMovieFilmCutMeasure,
  IAutoMovieSequenceShot,
} from "@automovie/interface";

import type { IFilmFinding } from "../diagnostics/IFilmFinding";
import type { IFindings } from "../diagnostics/IFindings";
import { filmFinding } from "../diagnostics/filmFinding";

/** How the two values of a pair are named in a finding. */
const PAIRED = {
  side: "side of the line",
  first: "order across the picture",
} as const;

/**
 * Compare a measured cut with what its author states of it.
 *
 * A statement that does not hold is an error. Two subjects that change their side
 * or their order without a statement are a warning. Sizes and turns have no
 * bound of their own, so they are compared only with a stated one.
 *
 * @param measure The cut, or a text that says why there is none to measure.
 * @param rules The statements of the play after the cut.
 * @param place Path of that play.
 */
export function judgeCut(
  measure: Pick<IAutoMovieFilmCutMeasure, "subjects" | "pairs"> | string,
  rules: readonly IAutoMovieSequenceShot.ICutRule[],
  place: readonly (string | number)[],
): IFindings {
  const found: IFindings = { errors: [], warnings: [] };
  const stated: Set<string> = new Set();
  function key(type: "side" | "order", a: string, b: string): string {
    return JSON.stringify([
      type,
      ...[a, b].sort(AutoMovieGeometryText.compareCodeUnits),
    ]);
  }
  for (const [i, rule] of rules.entries()) {
    if ("between" in rule) stated.add(key(rule.type, ...rule.between));
    const reason: string | null = typeof measure === "string"
      ? measure
      : missRule(measure, rule);
    if (reason !== null)
      found.errors.push(filmFinding("film.cut", "edit", [...place, "cut", i], rule,
        "What the edit states of this cut", reason,
        "Move a camera or a subject, or change the statement."));
  }
  if (typeof measure === "string") return found;
  for (const { a, b, outgoing, incoming } of measure.pairs) {
    const changed: readonly string[] = ([["side", "side"], ["order", "first"]] as const).flatMap(
      ([type, field]): readonly string[] =>
        outgoing[field] !== null && incoming[field] !== null &&
          outgoing[field] !== incoming[field] && !stated.has(key(type, a, b))
          ? [`the ${PAIRED[field]} from "${outgoing[field]}" to "${incoming[field]}"`]
          : [],
    );
    if (!changed.length) continue;
    const told: IFilmFinding = filmFinding(
      "film.cut",
      "edit",
      [...place, "cut"],
      [a, b],
      "A change that the edit states",
      `The cut changes for "${a}" and "${b}" ${changed.join(" and ")}, and the edit does not state it.`,
      "State the change if it is meant, or keep the cameras on one side of the two.",
    );
    found.warnings.push({ ...told, severity: "warning" });
  }
  return found;
}

/** Say why a statement does not hold, or nothing where it does. */
function missRule(
  { subjects, pairs }: Pick<IAutoMovieFilmCutMeasure, "subjects" | "pairs">,
  rule: IAutoMovieSequenceShot.ICutRule,
): string | null {
  if ("between" in rule) {
    const [a, b]: readonly [string, string] = rule.between;
    const pair: IAutoMovieFilmCutMeasure.IPair | undefined = pairs.find((
      one,
    ): boolean => one.a === a && one.b === b || one.a === b && one.b === a);
    if (!pair)
      return `"${a}" and "${b}" are not two subjects that both shots declare.`;
    const field: keyof typeof PAIRED = rule.type === "side" ? "side" : "first";
    const before: string | null = pair.outgoing[field];
    const after: string | null = pair.incoming[field];
    if (before === null || after === null)
      return `"${a}" and "${b}" have no ${PAIRED[field]} ${before === null ? "before" : "after"} the cut.`;
    return (before !== after) === rule.changes ? null :
      `The ${PAIRED[field]} of "${pair.a}" and "${pair.b}" is "${before}" before and "${after}" after the cut.`;
  }
  const subject: IAutoMovieFilmCutMeasure.ISubject | undefined = subjects.find((
    { id },
  ): boolean => id === rule.of);
  if (!subject) return `"${rule.of}" is no subject that both shots declare.`;
  const value: number | null = subject[rule.type];
  if (value === null)
    return subject.missing === null
      ? `"${rule.of}" has no height in both pictures.`
      : `"${rule.of}" is not whole in front of the ${subject.missing === "both" ? "cameras of both shots" : `camera of the ${subject.missing} shot`}.`;
  const { minimum = -Infinity, maximum = Infinity } = rule;
  return value >= minimum && value <= maximum ? null :
    `The ${rule.type} of "${rule.of}" changes by ${value} ${rule.type === "size" ? "doublings" : "radians"}, outside ${minimum} to ${maximum}.`;
}
