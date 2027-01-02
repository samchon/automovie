import type {
  IAutoMovieResolvedOrder,
  IAutoMovieResolvedReads,
  IAutoMovieResolvedStaging,
} from "@automovie/interface";

import type { AutoMovieKinematicsSolveOrder } from "../../services/AutoMovieKinematicsSolveOrder";
import type { IReadWays } from "../staging-reading/IReadWays";
import type { ResolvedAtom } from "../staging-reading/ResolvedAtom";
import { limitUnknowns } from "../staging-reading/limitUnknowns";
import { listAtoms } from "../staging-reading/listAtoms";
import { prepareWays } from "../staging-reading/prepareWays";
import { prepareWishes } from "../staging-reading/prepareWishes";
import { readSources } from "../staging-reading/readSources";
import type { IStatementRow } from "./IStatementRow";
import { findCarried } from "./findCarried";
import { findParts } from "./findParts";
import { findShared } from "./findShared";
import { indexTies } from "./indexTies";
import { leaveUnread } from "./leaveUnread";
import { orderRowIdentity } from "./orderRowIdentity";
import { partialHoldOf } from "./partialHoldOf";
import { prepareLeaders } from "./prepareLeaders";
import { unknownNumbers } from "./unknownNumbers";

/**
 * Prepare to split statements of one staging that hold together into parts that can be solved
 * apart, in their order.
 *
 * The numbers of the unknowns, what each statement reads and what each rig ties hang on names and
 * joints alone, so they are found once. So is the answer for each set of statements, however many
 * seconds and values ask for it.
 */
export function prepareOrder(
  staging: IAutoMovieResolvedStaging,
  reads: IAutoMovieResolvedReads,
  cacheLeaders = true,
): (asked: IAsked) => IAutoMovieResolvedOrder {
  const { roots, ties: bonds } = reads;
  const incident = indexTies(bonds);
  const tied = new Set<number>();
  for (const { reads: inputs } of bonds)
    for (const member of inputs) tied.add(member);
  const wished = prepareWishes(staging);
  const still: Set<number> = new Set();
  for (let body: number = 0; body < staging.bodies.length; ++body)
    if (staging.bodies[body]!.fixed) still.add(roots[body]!);
  const cache = cacheLeaders ? {
    identity: orderRowIdentity(),
    leaders: new Map<number, ReturnType<typeof prepareLeaders>>(),
    answers: new Map<number, IAutoMovieResolvedOrder>(),
  } : null;

  return ({ active, demand, open, rows }) => {
    // Demand affects the order only through the filtered statements. Read
    // it before lookup so a changed row on the same demand object is seen.
    const counted: Int32Array = leaveUnread(
      { staging, reads, active, demand },
      tied,
    );
    if (!cache) return order(prepareLeaders(staging, counted), open, rows);
    const { identity, leaders, answers } = cache;
    const statements: number = identity(counted);
    const key: number[] = [statements, identity(rows), open === null ? -1 : open.length];
    if (open) for (const { body, root, coordinates } of open)
      key.push(body, root ? 1 : 0, identity(coordinates));
    const question: number = identity(key);
    const previous = answers.get(question);
    if (previous) return previous;
    let led = leaders.get(statements);
    if (!led) leaders.set(statements, (led = prepareLeaders(staging, counted)));
    const answer = order(led, open, rows);
    answers.set(question, answer);
    return answer;
  };

  function order(
    led: ReturnType<typeof prepareLeaders>,
    stated: IAsked["open"],
    kept: Int32Array,
  ): IAutoMovieResolvedOrder {
    const { statements, based, shares } = led;
    const openSet: Set<number> = stated === null
      ? movable(statements)
      : new Set<number>(stated.flatMap((one) => unknownNumbers(roots, one)));
    const { carried, holders } = findCarried(
      staging,
      roots,
      led.leaders,
      openSet,
      {
        rows: kept,
        based,
      },
    );
    const hasPartialCarry: boolean[] = [false];
    const carryHolders: readonly (ReturnType<typeof partialHoldOf>)[] =
      holders.map((held, body: number) => {
        if (held !== null) return held;
        const relation: number = led.leaders[body]!;
        if (
          relation < 0 ||
          kept.includes(relation) ||
          based.has(body) ||
          openSet.has(roots[body]!) === false
        )
          return null;
        const partial = partialHoldOf(staging.statements[relation]!, body);
        if (partial !== null) hasPartialCarry[0] = true;
        return partial;
      });
    const walks: ReturnType<typeof prepareWays> = prepareWays(
      staging,
      roots,
      holders,
    );
    const carryWalks: ReturnType<typeof prepareWays> | null = hasPartialCarry[0]
      ? prepareWays(staging, roots, carryHolders)
      : null;
    const carriers: ReadonlySet<number> = new Set<number>(
      carried.map(({ statement }): number => statement),
    );
    // When callers leave `open` unspecified (`null`), a statement moving a partially held body
    // also opens the movable bearer unknowns reached through its carrying hold (and any ties).
    if (stated === null && carryWalks !== null) {
      const added: number[] = [];
      for (const one of statements) {
        if (carriers.has(one)) continue;
        const { unknowns, moves } = reads.statements[one]!;
        if (
          !unknowns.some(
            ({ body, root }): boolean =>
              root &&
              holders[body] === null &&
              carryHolders[body] !== null &&
              led.leaders[body] !== one &&
              moves.includes(roots[body]!),
          )
        )
          continue;
        const resolved = staging.statements[one]!;
        const atoms = listAtoms(resolved);
        const walked = carryWalks(readSources(staging, roots, resolved, atoms, wished));
        const limited = limitUnknowns(staging, roots, resolved, atoms, walked.may);
        for (const extra of limited)
          if (!still.has(extra) && !openSet.has(extra)) {
            openSet.add(extra);
            added.push(extra);
          }
      }
      if (added.length > 0) {
        const visited = new Set<number>();
        for (const unknown of added)
          for (const index of incident.get(unknown) ?? []) {
            if (visited.has(index)) continue;
            visited.add(index);
            const row = bonds[index]!;
            if (row.moves)
              for (const member of row.unknowns)
                if (!still.has(member) && !openSet.has(member)) {
                  openSet.add(member);
                  added.push(member);
                }
          }
      }
    }
    const open: ReadonlySet<number> = openSet;
    const read: readonly IStatementRow[] = statements.filter((
      one: number,
    ): boolean => carriers.has(one) === false).map(
      (one: number): IStatementRow =>
        readRow(one, open, holders, carryHolders, walks, carryWalks, led.leaders),
    );
    const moving: readonly IStatementRow[] = read.filter(
      ({ own }): boolean => own.length > 0,
    );
    return {
      parts: findParts(roots, moving, openTies(open)),
      carried,
      shared: findShared(staging, roots, shares, open),
      given: Int32Array.from(
        read.filter(({ own }): boolean => own.length === 0).map(
          ({ statement }): number => statement,
        ),
      ),
      masses: [],
    };
  }

  /** Even a passive tie joins its open ends. Keep the declaration order of the rig. */
  function openTies(open: ReadonlySet<number>): readonly (readonly number[])[] {
    const found = new Set<number>();
    for (const unknown of open)
      for (const index of incident.get(unknown) ?? []) found.add(index);
    const ties: number[][] = [];
    for (const index of Array.from(found).sort((a, b) => a - b)) {
      const row: number[] = [];
      for (const member of bonds[index]!.unknowns)
        if (open.has(member)) row.push(member);
      if (row.length > 1) ties.push(row);
    }
    return ties;
  }

  /** All that the statements let move, with what a rig moves along. A fixed root stays. */
  function movable(statements: readonly number[]): Set<number> {
    const all: Set<number> = new Set<number>();
    for (const one of statements)
      for (const unknown of reads.statements[one]!.moves)
        if (
        !still.has(unknown)
      )
        all.add(unknown);
    const visited = new Set<number>();
    for (const unknown of all)
      for (const index of incident.get(unknown) ?? []) {
        if (visited.has(index)) continue;
        visited.add(index);
        const row = bonds[index]!;
        if (row.moves) for (const member of row.unknowns) all.add(member);
      }
    return all;
  }

  /** What a statement may move and only reads, seen through the bodies that are carried. */
  function readRow(
    statement: number,
    open: ReadonlySet<number>,
    holders: ReturnType<typeof findCarried>["holders"],
    carryHolders: readonly (ReturnType<typeof partialHoldOf>)[],
    walks: ReturnType<typeof prepareWays>,
    carryWalks: ReturnType<typeof prepareWays> | null,
    leading: Int32Array,
  ): IStatementRow {
    const { unknowns } = reads.statements[statement]!;
    let read: Iterable<number> = reads.statements[statement]!.reads;
    let may: Iterable<number> = reads.statements[statement]!.moves;
    if (
      unknowns.some(({ body, root }): boolean => root && holders[body] !== null)
    ) {
      const resolved: IAutoMovieResolvedStaging["statements"][number] = staging.statements[statement]!;
      const atoms: readonly ResolvedAtom[] = listAtoms(resolved);
      const walked: IReadWays = walks(
        readSources(staging, roots, resolved, atoms, wished),
      );
      read = walked.reads;
      may = limitUnknowns(staging, roots, resolved, atoms, walked.may);
    }
    const moving: number[] = Array.from(may);
    if (
      carryWalks !== null &&
      unknowns.some(
        ({ body, root }): boolean =>
          root &&
          holders[body] === null &&
          carryHolders[body] !== null &&
          leading[body] !== statement &&
          moving.includes(roots[body]!),
      )
    ) {
      const resolved: IAutoMovieResolvedStaging["statements"][number] =
        staging.statements[statement]!;
      const atoms: readonly ResolvedAtom[] = listAtoms(resolved);
      const walked: IReadWays = carryWalks(
        readSources(staging, roots, resolved, atoms, wished),
      );
      const limited: ReadonlySet<number> = limitUnknowns(
        staging,
        roots,
        resolved,
        atoms,
        walked.may,
      );
      read = new Set<number>([...read, ...walked.reads]);
      for (const extra of limited) moving.push(extra);
    }
    const own: readonly number[] = moving.filter(
      (one: number): boolean => open.has(one),
    );
    const moved: ReadonlySet<number> = new Set<number>(own);
    return {
      statement,
      own: Array.from(moved),
      uses: Array.from(new Set<number>(read)).filter(
        (one: number): boolean => open.has(one) && moved.has(one) === false,
      ),
    };
  }
}

/** What is asked of one staging. */
type IAsked = Omit<AutoMovieKinematicsSolveOrder.IProps, "staging" | "reads">;
