import type {
  IAutoMovieResolvedFrame,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { AutoMovieKinematicsContactPlacing } from "../../services/AutoMovieKinematicsContactPlacing";
import { isSameFrame } from "../frame-moving/isSameFrame";
import { findPieces } from "../pose-joining/findPieces";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import { answerWith } from "../staged-answers/answerWith";
import { prepareWeights } from "../tree-sweep/prepareWeights";
import type { IContactSource } from "./IContactSource";
import type { IContactSpan } from "./IContactSpan";
import type { ISettledContact } from "./ISettledContact";
import type { IStandingContact } from "./IStandingContact";
import type { RelationDirection } from "./RelationDirection";
import type { RelationStatement } from "./RelationStatement";
import { findContactSides } from "./findContactSides";
import { indexContacts } from "./indexContacts";
import { listContactSpans } from "./listContactSpans";
import { listDirections } from "./listDirections";
import { placeContact } from "./placeContact";
import { readOutline } from "./readOutline";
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
 *
 * Several contacts can be placed at the same common mass, so one request weighs the links of each
 * rig once. A mass that is assumed is told where the statement that reads it is solved, not here.
 */
export function placeContacts(
  given: AutoMovieKinematicsContactPlacing.IProps,
): IAutoMovieStagingResult<readonly AutoMovieKinematicsContactPlacing.IPlace[], readonly AutoMovieKinematicsContactPlacing.IPlace[]> {
  let lookup: ReturnType<typeof findPieces.prepare> | undefined;
  const props: IContactSource = {
    ...given,
    weigh: prepareWeights(),
    outline: readOutline.prepare(),
    placements: new Map(),
    lookup: () => (lookup ??= findPieces.prepare(given.pieces)),
  };
  const { staging, schedule } = props;
  const { statements } = staging;
  const spans: readonly IContactSpan[] = listContactSpans(props);
  const directionLists = new Map<number, readonly RelationDirection[]>();
  const rested: IContactSpan[] = [];
  const other: IContactSpan[] = [];
  for (const span of spans)
    (directionsOf(span.statement).some(({ type }) => type === "rested") ? rested : other).push(span);
  const rows: readonly IRow[] = joinRows(rested);
  if (rows.length === 0) return { success: true, value: [] };

  const held: IHeld[] = other.flatMap((span) => {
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
  const open: IOpenRow[] = [];
  for (const row of rows) {
    const span: IContactSpan = row.spans[0]!;
    const sides = findContactSides(staging, span.statement);
    const place: AutoMovieKinematicsContactPlacing.IPlace | null = startContact(
      props,
      span,
      sides,
      directionsOf(span.statement),
    );
    if (place) settle(row, { place, heading: null });
    else open.push({ ...row, sides });
  }
  if (open.length === 1) {
    // Fast path for a single open row: avoid endpoint sorting and index allocation.
    const row = open[0]!;
    const findings: StagedFinding[] = [];
    const span: IContactSpan = row.spans[0]!;
    const beside: IStandingContact[] = [];
    for (let i = 0; i < held.length; ++i) {
      const one = held[i]!;
      if (
        (one.span.from < row.to && row.from < one.span.to) ||
        (one.span.from === row.from && one.span.to === row.to)
      )
        beside.push(one.standing);
    }
    settle(row, placeContact(props, span, beside, findings, row.sides));
    told.push(...findings.map((one) => [span.statement, one] as const));
  } else if (open.length > 1) {
    // A relation may rest either of its frames on the next row's ground.
    // Use local ids so the space for unrelated grounds stays additive.
    type Bucket = {
      readonly endpoints: number[];
      readonly standing: IStandingContact[];
      index?: ReturnType<typeof indexContacts>;
    };
    const buckets = new Map<string, Bucket>();
    const groundOf = ({ sides }: IOpenRow): string | undefined => {
      const frame = sides.success ? sides.value.ground : null;
      return frame?.type === "fixed" ? `${frame.body}/${frame.link}` : undefined;
    };
    for (const row of open) {
      const ground = groundOf(row);
      if (ground === undefined) continue;
      let bucket = buckets.get(ground);
      if (!bucket) buckets.set(ground, bucket = { endpoints: [], standing: [] });
      bucket.endpoints.push(row.from, row.to);
    }
    const visit = (statement: number, use: (bucket: Bucket) => void): void => {
      const [a, b] = statements[statement]!.frames;
      if (a?.type !== "fixed" || b?.type !== "fixed") return;
      if (a.body === b.body && a.link === b.link) return;
      for (const frame of [a, b]) {
        const bucket = buckets.get(`${frame.body}/${frame.link}`);
        if (bucket) use(bucket);
      }
    };
    for (const { span, standing } of held)
      visit(standing.statement, ({ endpoints }) => endpoints.push(span.from, span.to));
    for (const row of open)
      visit(row.spans[0]!.statement, ({ endpoints }) => endpoints.push(row.from, row.to));
    for (const bucket of buckets.values())
      bucket.index = indexContacts(bucket.endpoints, bucket.endpoints.length / 2);
    const insert = ({ span, standing }: IHeld): void => {
      visit(standing.statement, (bucket) => {
        bucket.index!.insert(bucket.standing.length, span.from, span.to);
        bucket.standing.push(standing);
      });
    };
    for (const one of held) insert(one);
    for (const row of open) {
      const findings: StagedFinding[] = [];
      const span = row.spans[0]!;
      const ground = groundOf(row);
      const bucket = ground === undefined ? undefined : buckets.get(ground);
      const beside = bucket?.index!.query(row.from, row.to).map((id) => bucket.standing[id]!) ?? [];
      const beforeCount = held.length;
      settle(row, placeContact(props, span, beside, findings, row.sides));
      if (held.length > beforeCount) insert(held[beforeCount]!);
      told.push(...findings.map((one) => [span.statement, one] as const));
    }
  }
  return answerWith(
    settled.sort((a, b) => a.statement - b.statement),
    told.sort((a, b) => a[0] - b[0]).map(([, finding]) => finding),
  );

  function directionsOf(statement: number): readonly RelationDirection[] {
    const known = directionLists.get(statement);
    if (known) return known;
    const result = listDirections(statements[statement]!.statement as RelationStatement);
    directionLists.set(statement, result);
    return result;
  }

  /** Join what goes on under another statement, in the order of the first statement of each row. */
  function joinRows(all: readonly IContactSpan[]): readonly IRow[] {
    const joined: { spans: IContactSpan[]; first: number }[] = [];
    // Bucket rows ending at a second by frame signature and meet mode so mutually
    // incompatible tips do not force quadratic goesOn comparisons at shared instants.
    const ending = new Map<string, number[]>();
    const signatureOf = (statement: number): string => {
      const entry = statements[statement]!;
      const [a, b] = entry.frames;
      return `${frameSignature(a!)}|${frameSignature(b!)}|${(entry.statement as RelationStatement).meet}`;
    };
    for (const span of all) {
      const sig = signatureOf(span.statement);
      // Only a row ending here with matching frame signature can continue. The first created
      // row wins, even if an older row was extended after a younger one was made.
      let index = joined.length;
      for (const candidate of ending.get(`${span.from}|${sig}`) ?? [])
        if (candidate < index && goesOn(joined[candidate]!.spans.at(-1)!, span))
          index = candidate;
      if (index === joined.length) joined.push({ spans: [], first: span.statement });
      const row = joined[index]!;
      row.spans.push(span);
      row.first = Math.min(row.first, span.statement);
      if (span.from === span.to) continue;
      const endKey = `${span.to}|${sig}`;
      const previous = ending.get(endKey);
      if (previous) previous.push(index);
      else ending.set(endKey, [index]);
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

/** One in which no body begins, so that its place is chosen. */
interface IOpenRow extends IRow {
  /** The sides of its first contact. */
  readonly sides: ReturnType<typeof findContactSides>;
}

/** Coarse equality key compatible with `isSameFrame` for bucketing join candidates. */
function frameSignature(frame: IAutoMovieResolvedFrame): string {
  if (frame.type === "fixed") {
    const { position: p, rotation: r } = frame.transform;
    return `F:${frame.body}:${frame.link}:${frame.site}:${p.x}:${p.y}:${p.z}:${r.x}:${r.y}:${r.z}:${r.w}`;
  }
  if (frame.type === "derived")
    return `D:${frame.rule.type}:${frame.bodies.join(",")}:${frame.of.length}`;
  return frame.type;
}

/** Something that stands, with the seconds in which it does. */
interface IHeld {
  readonly span: Omit<IContactSpan, "statement">;
  readonly standing: IStandingContact;
}
