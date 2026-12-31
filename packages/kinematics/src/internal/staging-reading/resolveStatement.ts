import { AutoMovieGeometryRigReadingOperations } from "@automovie/geometry";
import type {
  IAutoMovieResolvedMoment,
  IAutoMovieResolvedRig,
  IAutoMovieResolvedStaging,
  IAutoMovieResolvedStatement,
  IAutoMovieStagingResult,
  IAutoMovieStagingStatement,
} from "@automovie/interface";

import type { AutoMovieKinematicsStatementResolving } from "../../services/AutoMovieKinematicsStatementResolving";
import type { IReading } from "./IReading";
import type { IReadingEntry } from "./IReadingEntry";
import { addressKey } from "./addressKey";
import { answerReading } from "./answerReading";
import { createReading } from "./createReading";
import { expandOscillation } from "./expandOscillation";
import { goalWindow } from "./goalWindow";
import { isLateChoice } from "./isLateChoice";
import { listStagingRemedies } from "./listStagingRemedies";
import { listStatements } from "./listStatements";
import { ownMomentKey } from "./ownMomentKey";
import { readMended } from "./readMended";
import { readStatement } from "./readStatement";
import { readWinding } from "./readWinding";
import { recallDecisions } from "./recallDecisions";
import { recallParts } from "./recallParts";
import { settleWindings } from "./settleWindings";
import { tieMoments } from "./tieMoments";

/** Read one more statement with the names and the moments of a staging that was read. */
export function resolveStatement(
  { staging, statement }: AutoMovieKinematicsStatementResolving.IProps,
): IAutoMovieStagingResult<IAutoMovieResolvedStatement, IAutoMovieResolvedStatement | null> {
  return prepare(staging)(statement);
}

resolveStatement.prepare = prepare;

/**
 * Reconstruct the closed graph once for a series of questions or remedies.
 * Names, moments and bounds belong to the staging. A question contributes no
 * bounds and can only refer to moments that already exist.
 */
function prepare(
  staging: IAutoMovieResolvedStaging,
): (statement: IAutoMovieStagingStatement) => ReturnType<typeof resolveStatement> {
  const rigs: Readonly<Record<string, IAutoMovieResolvedRig>> = Object.fromEntries(
    staging.bodies.map(({ id, rig }) => [id, rig]),
  );
  const reading: IReading = createReading(
    "AutoMovieKinematicsStatementResolving.resolve",
    staging.staging,
    rigs,
    recallDecisions(staging),
    true,
  );
  const { moments } = reading;
  listStatements(reading, staging.staging.statements, ["statements"]);
  const { moments: original, durations, statements } = staging;
  settleWindings.recall(reading, statements);
  recall({ moments: original, durations, statements }, moments.length);
  for (let i = moments.length; i < original.length; ++i) moments.push(original[i]!);
  for (const duration of durations) reading.durations.push(duration);
  recallParts(reading, { statements, durations });
  reading.resolved = statements;
  let ties: ReturnType<typeof tieMoments> | undefined;
  const coincides = (from: number, to: number): boolean =>
    (ties ??= tieMoments(reading))(from, to);
  return (statement) => {
    const { value, errors, warnings } = readMended(
      { statement },
      {
        read: (text) => readAgainst(reading, text.statement),
        isLeft: (): boolean => true,
        propose: listStagingRemedies,
        order: [],
      },
    );
    return answerReading(value === null ? null : goalWindow(reading, value, coincides), errors, warnings);
  };

  /** Find again which moments an offset, a share, a called off group or a late choice has made. */
  function recall(
    { durations, moments: all, statements }: Pick<IAutoMovieResolvedStaging, "moments" | "durations" | "statements">,
    listed: number,
  ): void {
    let owners: Set<string> | undefined;
    all.forEach((
      { between, statement: owner, side }: IAutoMovieResolvedMoment,
      moment: number,
    ): void => {
      if (between !== null)
        reading.derived.set(`${between.from} ${between.to} ${between.share}`, moment);
      if (moment < listed || owner === null || side === "at") return;
      if (owners === undefined) {
        owners = new Set();
        for (const { address, cuts } of statements)
          if (cuts.length > 0) owners.add(addressKey(address));
        for (const { address, node } of reading.entries)
          if (node.type === "choice" && isLateChoice(node)) owners.add(addressKey(address));
      }
      if (!owners.has(addressKey(owner))) return;
      // An offset of the edge has the same owner and side, and it always comes later.
      const key: string = ownMomentKey(owner, side);
      if (reading.derived.has(key) === false) reading.derived.set(key, moment);
    });
    for (const { from, to, least, most, statement: owner } of durations)
      if (
        to >= listed &&
        least === most &&
        all[to]!.between === null &&
        sameOwner(owner, all[from]!.statement)
      ) {
        reading.derived.set(`${from} ${least}`, to);
        const ties = all[to]!.offsetTies;
        if (ties === undefined) continue;
        for (const other of ties) {
          const key: string = `tie ${from} ${other}`;
          const prior: number | undefined = reading.derived.get(key);
          reading.derived.set(key, prior === undefined || prior === to ? to : -1);
        }
      }
  }
}

/** The property order of an address has no bearing on its identity. */
function sameOwner(
  left: IAutoMovieResolvedMoment["statement"],
  right: IAutoMovieResolvedMoment["statement"],
): boolean {
  if (left === right) return true;
  if (left === null || right === null) return false;
  return left.path.length === right.path.length && left.passes.length === right.passes.length &&
    left.path.every((name, i) => name === right.path[i]) &&
    left.passes.every((pass, i) => pass === right.passes[i]);
}

/** Only a textual order that gained no temporary moment may serve another question. */
function readAgainst(
  base: IReading,
  statement: IAutoMovieStagingStatement,
): { readonly report: AutoMovieGeometryRigReadingOperations.IReadingReport; readonly value: IAutoMovieResolvedStatement } {
  const { top, report: initial } = base;
  const report: AutoMovieGeometryRigReadingOperations.IReadingReport = {
    producer: initial.producer,
    errors: [...initial.errors],
    warnings: [...initial.warnings],
    told: [...initial.told],
    remedies: new Map(initial.remedies),
  };
  const reading: IReading = {
    ...base, report, usedValues: new Set(), open: [],
    operands: undefined, tableRows: base.tableRows ??= new Map(), resolvedEdges: undefined,
    openSet: undefined, cycleMembers: undefined, offsetTies: undefined,
    mannerTargets: undefined, pendingManners: undefined,
  };
  const segments: AutoMovieGeometryRigReadingOperations.ReadingPath = ["statement"];
  if (
    statement.type === "group" ||
    statement.type === "cycle" ||
    statement.type === "choice" ||
    statement.type === "instant"
  ) {
    AutoMovieGeometryRigReadingOperations.addFinding(report, {
      kind: "unsupported",
      segments: [...segments, "type"],
      value: statement.type,
      expected: "A single statement that lasts or happens at a known moment",
      reason: `A ${statement.type} makes moments that the staging does not have.`,
      fix: "State what it holds one by one.",
    });
    return { report, value: undefined as never };
  }
  if (statement.type === "relation" && statement.except !== undefined) {
    AutoMovieGeometryRigReadingOperations.addFinding(report, {
      kind: "unsupported",
      segments: [...segments, "except"],
      expected: "A relation that holds in one time",
      reason: "Each time that exclusions leave to a relation is a statement of its own, and one statement is asked here.",
      fix: "Leave out the exclusions and state the one time that is asked.",
      remedy: { at: [...segments, "except"] },
    });
    return { report, value: undefined as never };
  }
  const node = statement.type === "keys" && statement.oscillation !== undefined
    ? expandOscillation(statement, report, segments)
    : statement;
  const entry: IReadingEntry = {
    node,
    segments,
    address: { path: [statement.id], passes: [] },
    scope: top,
    phase: 0,
    symmetries: [],
    number: -1,
    moment: -1,
    inside: [],
    open: false,
    cycle: null,
  };
  base.order = null;
  const isStated: boolean = readWinding(reading, entry);
  if (!isStated)
    AutoMovieGeometryRigReadingOperations.addFinding(report, {
      kind: "missing",
      segments: [...segments, "aim", "turns", "count"],
      expected: "An active whole-turn goal",
      reason: "These headings differ by at most a half turn, so there is no supplemental goal to resolve.",
      fix: "State a count of zero to ask explicitly for the short arc.",
    });
  const read: IAutoMovieResolvedStatement | null = isStated
    ? readStatement(reading, entry)
    : null;
  const { order } = reading;
  if (order && order.reading.moments.length === base.moments.length &&
      order.reading.durations.length === base.durations.length)
    base.order = order;
  return { report, value: read! };
}
