import type {
  IAutoMovieResolvedOrder,
  IAutoMovieResolvedStaging,
} from "@automovie/interface";

import type { AutoMovieKinematicsSolveOrder } from "../../services/AutoMovieKinematicsSolveOrder";
import type { IReadWays } from "../staging-reading/IReadWays";
import type { ResolvedAtom } from "../staging-reading/ResolvedAtom";
import { findWays } from "../staging-reading/findWays";
import { limitUnknowns } from "../staging-reading/limitUnknowns";
import { listAtoms } from "../staging-reading/listAtoms";
import { numberUnknowns } from "../staging-reading/numberUnknowns";
import { readSources } from "../staging-reading/readSources";
import type { ILeadPart } from "./ILeadPart";
import type { IRelationLead } from "./IRelationLead";
import type { IRelationShareRow } from "./IRelationShareRow";
import type { IRigTie } from "./IRigTie";
import type { IStatementRow } from "./IStatementRow";
import { findCarried } from "./findCarried";
import { findParts } from "./findParts";
import { findRootWays } from "./findRootWays";
import { findShared } from "./findShared";
import { frameBodies } from "./frameBodies";
import { groupMasses } from "./groupMasses";
import { readLeads } from "./readLeads";
import { rigTies } from "./rigTies";
import { settleLeaders } from "./settleLeaders";
import { unknownNumbers } from "./unknownNumbers";
import { wholeLeaders } from "./wholeLeaders";

/** Split some statements that hold together into parts that can be solved apart, in their order. */
export function orderSolve(
  { staging, reads, active, open: stated, rows }: AutoMovieKinematicsSolveOrder.IProps,
): IAutoMovieResolvedOrder {
  const roots: Int32Array = numberUnknowns(staging);
  const statements: readonly number[] = Array.from(new Set<number>(active)).sort(
    (a: number, b: number): number => a - b,
  );
  const ties: readonly IRigTie[] = staging.bodies.flatMap(
    (_, body: number): readonly IRigTie[] => rigTies(staging, roots, body),
  );
  const open: ReadonlySet<number> = stated === null
    ? movable()
    : new Set<number>(stated.flatMap((one) => unknownNumbers(roots, one)));
  const ways: ReadonlySet<number> = findRootWays(staging, statements);
  const leads: readonly IRelationLead[] = readLeads(
    staging,
    statements.filter(isRelation),
    ways,
  );
  const shares: readonly IRelationShareRow[] = settleLeaders(
    staging,
    leads,
    (groups) =>
      groups.map(
        (): ILeadPart => ({ part: 1 / groups.length, gains: null, yields: null }),
      ),
  );
  const leaders: Int32Array = wholeLeaders(staging, shares);
  const based: ReadonlySet<number> = findRootWays(
    staging,
    statements.filter(
      (one: number): boolean => staging.statements[one]!.statement.type === "base",
    ),
  );
  const { carried, holders } = findCarried(staging, roots, leaders, open, {
    rows,
    based,
  });
  const carriers: ReadonlySet<number> = new Set<number>(
    carried.map(({ statement }): number => statement),
  );
  const read: readonly IStatementRow[] = statements.filter((
    one: number,
  ): boolean => carriers.has(one) === false).map(
    readRow,
  );
  const moving: readonly IStatementRow[] = read.filter(
    ({ own }): boolean => own.length > 0,
  );
  const rowTies: readonly (readonly number[])[] = Array.from(rows).flatMap(
    (statement: number): readonly (readonly number[])[] => {
      const row: IStatementRow | undefined = moving.find(
        (one) => one.statement === statement,
      );
      if (row === undefined || row.uses.length === 0) return [];
      return [[...row.own, ...row.uses]];
    },
  );
  return {
    parts: findParts(
      roots,
      moving,
      [
        ...ties
          .map(({ unknowns }): readonly number[] =>
            unknowns.filter((one: number): boolean => open.has(one)),
          )
          .filter(({ length }): boolean => length > 1),
        ...rowTies,
      ],
    ),
    carried,
    shared: findShared(staging, roots, shares, open),
    given: Int32Array.from(
      read.filter(({ own }): boolean => own.length === 0).map(
        ({ statement }): number => statement,
      ),
    ),
    masses: groupMasses(
      staging,
      roots,
      leads,
      ways,
      open,
      new Set<number>(carried.map(({ body }): number => body)),
    ),
  };

  function isRelation(one: number): boolean {
    return staging.statements[one]!.statement.type === "relation";
  }

  /** All that the statements let move, with what a rig moves along. A fixed root stays. */
  function movable(): ReadonlySet<number> {
    const all: Set<number> = new Set<number>(statements.flatMap((one: number) => reads.statements[one]!.may.flatMap((
      part,
    ) => unknownNumbers(roots, part)))
      .filter((unknown: number): boolean => staging.bodies.some((
        { fixed },
        body: number,
      ): boolean => fixed && roots[body] === unknown) === false));
    for (let size: number = -1; size !== all.size;) {
      size = all.size;
      for (const { unknowns, moves } of ties)
        if (
        moves &&
        unknowns.some((
        one: number,
      ): boolean => all.has(one))
      )
        for (
        const one of
        unknowns
      )
        all.add(one);
    }
    return all;
  }

  /** What a statement may move and only reads, seen through the bodies that are carried. */
  function readRow(statement: number): IStatementRow {
    const { unknowns, may, masses } = reads.statements[statement]!;
    let found: IReadWays = {
      reads: new Set<number>(
        unknowns.flatMap((one) => unknownNumbers(roots, one)),
      ),
      may: new Set<number>(may.flatMap((one) => unknownNumbers(roots, one))),
    };
    if (
      unknowns.some(({ body, root }): boolean => root && holders[body] !== null)
    ) {
      const resolved: IAutoMovieResolvedStaging["statements"][number] = staging.statements[statement]!;
      const atoms: readonly ResolvedAtom[] = listAtoms(resolved);
      const walked: IReadWays = findWays(
        staging,
        roots,
        holders,
        readSources(staging, roots, resolved, atoms),
      );
      found =
        { reads: walked.reads, may: limitUnknowns(staging, roots, resolved, atoms, walked.may) };
    }
    // What a body carries weighs with it, so a common mass reads the joints of both.
    const loads: readonly number[] = masses.length === 0
      ? []
      : staging.bodies.flatMap((_, body: number): readonly number[] => {
          if (isBorne(body, masses) === false) return [];
          const own: readonly number[] = Array.from(
            { length: roots[body + 1]! - roots[body]! },
            (_one, index: number): number => roots[body]! + index,
          );
          return holders[body] === null ? own : own.slice(1);
        });
    const own: readonly number[] = [...found.may, ...(found.may.size > 0 ? loads : [])].filter(
      (one: number): boolean => open.has(one),
    );
    const moved: ReadonlySet<number> = new Set<number>(own);
    return {
      statement,
      own: Array.from(moved),
      uses: Array.from(new Set<number>([...found.reads, ...loads])).filter(
        (one: number): boolean => open.has(one) && moved.has(one) === false,
      ),
    };
  }

  /** Whether a body is led, step by step, by one of some others. */
  function isBorne(body: number, by: Int32Array): boolean {
    for (let at: number = body; leaders[at]! >= 0;) {
      const [a, b] = staging.statements[leaders[at]!]!.frames.slice(0, 2).map(
        frameBodies,
      ) as [readonly number[], readonly number[]];
      const holder: number | undefined = (a.length === 1 && a[0] === at
        ? b
        : a)[0];
      if (holder === undefined) return false;
      if (by.includes(holder)) return true;
      at = holder;
    }
    return false;
  }
}
