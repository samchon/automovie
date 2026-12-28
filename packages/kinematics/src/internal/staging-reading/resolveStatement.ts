import { AutoMovieGeometryRigReadingOperations as Reading } from "@automovie/geometry";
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
import { addressKey } from "./addressKey";
import { answerReading } from "./answerReading";
import { createReading } from "./createReading";
import { isLateChoice } from "./isLateChoice";
import { listStagingRemedies } from "./listStagingRemedies";
import { listStatements } from "./listStatements";
import { ownMomentKey } from "./ownMomentKey";
import { readMended } from "./readMended";
import { readStatement } from "./readStatement";
import { readWinding } from "./readWinding";
import { recallDecisions } from "./recallDecisions";
import { recallParts } from "./recallParts";

/** Read one more statement with the names and the moments of a staging that was read. */
export function resolveStatement(
  { staging, statement }: AutoMovieKinematicsStatementResolving.IProps,
): IAutoMovieStagingResult<IAutoMovieResolvedStatement, IAutoMovieResolvedStatement | null> {
  const { value, errors, warnings } = readMended(
    { statement },
    {
      read: (text) => readAgainst(staging, text.statement),
      isLeft: (): boolean => true,
      propose: listStagingRemedies,
      order: [],
    },
  );
  return answerReading(value, errors, warnings);
}

/** Read it as it stands. */
function readAgainst(
  staging: IAutoMovieResolvedStaging,
  statement: IAutoMovieStagingStatement,
): { readonly report: Reading.IReadingReport; readonly value: IAutoMovieResolvedStatement } {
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
  const { report, moments, top } = reading;
  const segments: Reading.ReadingPath = ["statement"];
  listStatements(reading, staging.staging.statements, ["statements"]);
  recall(staging, moments.length);
  moments.push(...staging.moments.slice(moments.length));
  reading.durations.push(...staging.durations);
  recallParts(reading, staging);
  reading.resolved = staging.statements;
  if (
    statement.type === "group" ||
    statement.type === "cycle" ||
    statement.type === "choice" ||
    statement.type === "instant"
  ) {
    Reading.addFinding(report, {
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
    Reading.addFinding(report, {
      kind: "unsupported",
      segments: [...segments, "except"],
      expected: "A relation that holds in one time",
      reason: "Each time that exclusions leave to a relation is a statement of its own, and one statement is asked here.",
      fix: "Leave out the exclusions and state the one time that is asked.",
      remedy: { at: [...segments, "except"] },
    });
    return { report, value: undefined as never };
  }
  const node = readWinding(statement);
  if (node === null) {
    Reading.addFinding(report, {
      kind: "missing",
      segments: [...segments, "aim", "turns", "count"],
      expected: "An active whole-turn goal",
      reason: "These headings differ by at most a half turn, so there is no supplemental goal to resolve.",
      fix: "State a count of zero to ask explicitly for the short arc.",
    });
    return { report, value: undefined as never };
  }
  const read: IAutoMovieResolvedStatement | null = readStatement(reading, {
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
  });
  return { report, value: read! };

  /** Find again which moments an offset, a share, a called off group or a late choice has made. */
  function recall(
    { durations, moments: all, statements }: IAutoMovieResolvedStaging,
    listed: number,
  ): void {
    const owners: ReadonlySet<string> = new Set([
      ...statements.flatMap(({ address, cuts }): readonly string[] => (cuts.length > 0 ? [addressKey(address)] : [])),
      ...reading.entries.flatMap(({ address, node }): readonly string[] => (node.type === "choice" && isLateChoice(node) ? [addressKey(address)] : [])),
    ]);
    all.forEach((
      { between, statement: owner, side }: IAutoMovieResolvedMoment,
      moment: number,
    ): void => {
      if (between !== null)
        reading.derived.set(`${between.from} ${between.to} ${between.share}`, moment);
      if (
        moment < listed || owner === null || side === "at" || owners.has(addressKey(owner)) === false
      )
        return;
      // An offset of the edge has the same owner and side, and it always comes later.
      const key: string = ownMomentKey(owner, side);
      if (reading.derived.has(key) === false) reading.derived.set(key, moment);
    });
    for (const { from, to, least, most, statement: owner } of durations)
      if (
        to >= listed &&
        least === most &&
        all[to]!.between === null &&
        JSON.stringify(owner) === JSON.stringify(all[from]!.statement)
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
