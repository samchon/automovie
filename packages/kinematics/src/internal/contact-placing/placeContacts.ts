import type { AutoMovieStagingFindingKind, IAutoMovieCompilerRegistry, IAutoMovieStagingResult } from "@automovie/interface";

import type { AutoMovieKinematicsContactPlacing } from "../../services/AutoMovieKinematicsContactPlacing";
import type { IContactSpan } from "./IContactSpan";
import type { RelationDirection } from "./RelationDirection";
import type { RelationStatement } from "./RelationStatement";
import { listContactSpans } from "./listContactSpans";
import { listDirections } from "./listDirections";
import { placeContact } from "./placeContact";
import { sameFrame } from "./sameFrame";

/** One relation with the values that it keeps. */
interface ISettled {
  readonly span: IContactSpan;
  readonly place: AutoMovieKinematicsContactPlacing.IPlace;
}

/**
 * Choose the values of every relation that rests, in the order of time, so that a contact
 * which goes on under another statement keeps its place. The answers and all findings stand
 * in the order of the staging.
 */
export function placeContacts(
  props: AutoMovieKinematicsContactPlacing.IProps,
): IAutoMovieStagingResult<readonly AutoMovieKinematicsContactPlacing.IPlace[]> {
  type Finding = IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>;
  const { statements } = props.staging;
  const settled: ISettled[] = [];
  const errors: (readonly [statement: number, finding: Finding])[] = [];
  const warnings: (readonly [statement: number, finding: Finding])[] = [];
  for (const span of listContactSpans(props)) {
    const { statement } = span;
    const before: ISettled | undefined = settled.find((one) => one.span.to === span.from && one.span.from < span.from
      && [0, 1].every((side) => sameFrame(statements[one.span.statement]!.frames[side]!, statements[statement]!.frames[side]!))
      && restsAlike(one.span.statement, statement));
    if (before) {
      settled.push({ span, place: { ...before.place, statement } });
      continue;
    }
    const answer = placeContact(props, span);
    warnings.push(...(answer.warnings ?? []).map((one) => [statement, one] as const));
    if (answer.success) settled.push({ span, place: answer.value });
    else errors.push(...answer.errors.map((one) => [statement, one] as const));
  }
  const order = (list: readonly (readonly [statement: number, finding: Finding])[]): readonly Finding[] =>
    [...list].sort((a, b) => a[0] - b[0]).map(([, finding]) => finding);
  const told = warnings.length > 0 ? { warnings: order(warnings) } : {};
  if (errors.length > 0) return { success: false, value: null, errors: order(errors), ...told };
  return { success: true, value: settled.map(({ place }) => place).sort((a, b) => a.statement - b.statement), ...told };

  /** Whether two relations meet alike and let the same directions rest, so that one value serves both. */
  function restsAlike(one: number, other: number): boolean {
    const [a, b] = [statements[one]!.statement as RelationStatement, statements[other]!.statement as RelationStatement];
    const next: readonly RelationDirection[] = listDirections(b);
    return a.meet === b.meet && listDirections(a).every(({ type }, index) => (type === "rested") === (next[index]!.type === "rested"));
  }
}
