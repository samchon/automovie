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
  if (open.length > 0) {
    // Coordinate-compress all held and open endpoints into integer slots so open-interval
    // overlap and exact-point overlap reduce to closed slot-range intersection:
    // point [p, p] -> [2p, 2p], open span (l, r) -> [2l + 1, 2r - 1].
    const raw: number[] = [];
    for (const one of held) raw.push(one.span.from, one.span.to);
    for (const row of open) raw.push(row.from, row.to);
    raw.sort((a, b) => a - b);
    const coords: number[] = [];
    for (const value of raw)
      if (coords.length === 0 || coords[coords.length - 1] !== value) coords.push(value);
    const rank = new Map<number, number>();
    for (let i = 0; i < coords.length; ++i) rank.set(coords[i]!, i);
    const maxSlot: number = Math.max(0, 2 * coords.length - 2);
    const treeSize: number = 4 * (maxSlot + 1);
    const cover: (number[] | undefined)[] = new Array(treeSize);
    const hasAny: (number[] | undefined)[] = new Array(treeSize);
    const seen = new Int32Array(held.length + open.length);
    let stamp = 0;

    const slotRange = (from: number, to: number): readonly [number, number] | null => {
      const l = rank.get(from);
      const r = rank.get(to);
      if (l === undefined || r === undefined || l > r) return null;
      return l === r ? [2 * l, 2 * l] : [2 * l + 1, 2 * r - 1];
    };
    const insertHeld = (id: number, from: number, to: number): void => {
      const range = slotRange(from, to);
      if (range === null) return;
      const [ql, qr] = range;
      const add = (node: number, nl: number, nr: number): void => {
        let anyList = hasAny[node];
        if (anyList === undefined) {
          anyList = [];
          hasAny[node] = anyList;
        }
        anyList.push(id);
        if (ql <= nl && nr <= qr) {
          let covList = cover[node];
          if (covList === undefined) {
            covList = [];
            cover[node] = covList;
          }
          covList.push(id);
          return;
        }
        const mid = (nl + nr) >>> 1;
        if (ql <= mid) add(2 * node, nl, mid);
        if (qr > mid) add(2 * node + 1, mid + 1, nr);
      };
      add(1, 0, maxSlot);
    };
    const queryHeld = (from: number, to: number): readonly IStandingContact[] => {
      const range = slotRange(from, to);
      if (range === null) return [];
      const [ql, qr] = range;
      ++stamp;
      const hits: number[] = [];
      const collect = (list: readonly number[] | undefined): void => {
        if (list === undefined) return;
        for (let i = 0; i < list.length; ++i) {
          const id = list[i]!;
          if (seen[id] !== stamp) {
            seen[id] = stamp;
            hits.push(id);
          }
        }
      };
      const visit = (node: number, nl: number, nr: number): void => {
        if (hasAny[node] === undefined) return;
        collect(cover[node]);
        if (ql <= nl && nr <= qr) {
          collect(hasAny[node]);
          return;
        }
        const mid = (nl + nr) >>> 1;
        if (ql <= mid) visit(2 * node, nl, mid);
        if (qr > mid) visit(2 * node + 1, mid + 1, nr);
      };
      visit(1, 0, maxSlot);
      if (hits.length > 1) hits.sort((a, b) => a - b);
      return hits.map((id) => held[id]!.standing);
    };

    for (let i = 0; i < held.length; ++i) insertHeld(i, held[i]!.span.from, held[i]!.span.to);
    for (const row of open) {
      const findings: StagedFinding[] = [];
      const span: IContactSpan = row.spans[0]!;
      // Two that only follow each other share one second and no time.
      const beside: readonly IStandingContact[] = queryHeld(row.from, row.to);
      const beforeCount = held.length;
      settle(row, placeContact(props, span, beside, findings));
      if (held.length > beforeCount) insertHeld(beforeCount, row.from, row.to);
      told.push(...findings.map((one) => [span.statement, one] as const));
    }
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
