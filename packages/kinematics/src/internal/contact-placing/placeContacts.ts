import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { AutoMovieKinematicsContactPlacing } from "../../services/AutoMovieKinematicsContactPlacing";
import { isSameFrame } from "../frame-moving/isSameFrame";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import { answerWith } from "../staged-answers/answerWith";
import type { IContactSpan } from "./IContactSpan";
import type { ISettledContact } from "./ISettledContact";
import type { IStandingContact } from "./IStandingContact";
import type { RelationDirection } from "./RelationDirection";
import type { RelationStatement } from "./RelationStatement";
import { listContactSpans } from "./listContactSpans";
import { listDirections } from "./listDirections";
import { placeContact } from "./placeContact";
import { readStanding } from "./readStanding";
import { startContact } from "./startContact";

/**
 * Choose the values of every relation that rests. Each of them gets a place, and what is wrong with
 * it is told. The answers and all findings stand in the order of the staging.
 *
 * What cannot give way is settled first: relations with stated numbers, and those in which a body
 * begins. The others follow in the order of their statements, and each goes beside what is
 * settled. A contact that goes on under another statement keeps its place, so it gives way for the
 * time of both.
 */
export function placeContacts(
  props: AutoMovieKinematicsContactPlacing.IProps,
): IAutoMovieStagingResult<readonly AutoMovieKinematicsContactPlacing.IPlace[], readonly AutoMovieKinematicsContactPlacing.IPlace[]> {
  const { staging, schedule } = props;
  const { statements } = staging;
  const spans: readonly IContactSpan[] = listContactSpans(props);
  const rests = ({ statement }: IContactSpan): boolean => directionsOf(statement).some(
    ({ type }) => type === "rested",
  );
  const rows: readonly IRow[] = joinRows(spans.filter(rests));
  if (rows.length === 0) return { success: true, value: [] };

  const held: IHeld[] = spans.filter((span) => !rests(span)).flatMap((span) => {
    const standing: IStandingContact | null = readStanding(
      staging,
      schedule,
      span,
    );
    return standing ? [{ span, standing }] : [];
  });
  const settled: AutoMovieKinematicsContactPlacing.IPlace[] = [];
  const told: (readonly [statement: number, finding: StagedFinding])[] = [];
  const settle = (row: IRow, { place, heading }: ISettledContact): void => {
    for (const { statement } of row.spans)
      settled.push({ ...place, statement });
    const standing: IStandingContact | null = readStanding(
      staging,
      schedule,
      row.spans[0]!,
      place.values,
      heading,
    );
    if (standing) held.push({ span: row, standing });
  };
  const open: readonly IRow[] = rows.filter((row) => {
    const place: AutoMovieKinematicsContactPlacing.IPlace | null = startContact(
      props,
      row.spans[0]!,
    );
    if (place) settle(row, { place, heading: null });
    return place === null;
  });
  for (const row of open) {
    const findings: StagedFinding[] = [];
    const span: IContactSpan = row.spans[0]!;
    // Two that only follow each other share one second and no time.
    const beside: readonly IStandingContact[] = held
      .filter((one) => (one.span.from < row.to && row.from < one.span.to) || (one.span.from === row.from && one.span.to === row.to))
      .map(({ standing }) => standing);
    settle(row, placeContact(props, span, beside, findings));
    told.push(...findings.map((one) => [span.statement, one] as const));
  }
  return answerWith(
    settled.sort((a, b) => a.statement - b.statement),
    told.sort((a, b) => a[0] - b[0]).map(([, finding]) => finding),
  );

  function directionsOf(statement: number): readonly RelationDirection[] {
    return listDirections(
      statements[statement]!.statement as RelationStatement,
    );
  }

  /** Join what goes on under another statement, in the order of the first statement of each row. */
  function joinRows(all: readonly IContactSpan[]): readonly IRow[] {
    const joined: { spans: IContactSpan[]; first: number }[] = [];
    const ending = new Map<number, number[]>();
    for (const span of all) {
      // Only a row ending here can continue. The first created row wins,
      // even if an older row was extended after a younger one was made.
      let index = joined.length;
      for (const candidate of ending.get(span.from) ?? [])
        if (candidate < index && goesOn(joined[candidate]!.spans.at(-1)!, span))
          index = candidate;
      if (index === joined.length) joined.push({ spans: [], first: span.statement });
      const row = joined[index]!;
      row.spans.push(span);
      row.first = Math.min(row.first, span.statement);
      if (span.from === span.to) continue;
      const previous = ending.get(span.to);
      if (previous) previous.push(index);
      else ending.set(span.to, [index]);
    }
    return joined.sort((a, b) => a.first - b.first).map(({ spans }) => ({
      spans, from: spans[0]!.from, to: spans.at(-1)!.to,
    }));
  }

  /**
   * Whether a contact begins where another one of the same frames ends, meets alike and lets the same
   * directions rest, so that one value serves both.
   */
  function goesOn(one: IContactSpan, next: IContactSpan): boolean {
    if (one.to !== next.from || one.from >= next.from) return false;
    const [a, b] = [statements[one.statement]!, statements[next.statement]!];
    const directions: readonly RelationDirection[] = directionsOf(
      next.statement,
    );
    return [0, 1].every((side) => isSameFrame(a.frames[side]!, b.frames[side]!))
      && (a.statement as RelationStatement).meet === (b.statement as RelationStatement).meet
      && directionsOf(one.statement).every((direction, index) => {
        const following = directions[index]!;
        if (direction.type !== "rested") return following.type !== "rested";
        return following.type === "rested" && direction.at === undefined && following.at === undefined;
      });
  }
}

/**
 * Contacts that keep one place, because each goes on where the last one ended. The first of them
 * decides it for all.
 */
interface IRow {
  readonly spans: readonly IContactSpan[];

  /** Seconds from the begin of its first one to the end of its last one. */
  readonly from: number;
  readonly to: number;
}

/** Something that stands, with the seconds in which it does. */
interface IHeld {
  readonly span: Omit<IContactSpan, "statement">;
  readonly standing: IStandingContact;
}
