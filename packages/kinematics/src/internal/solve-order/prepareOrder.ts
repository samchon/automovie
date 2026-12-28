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
import { frameBodies } from "./frameBodies";
import { groupMasses } from "./groupMasses";
import { indexTies } from "./indexTies";
import { leaveUnread } from "./leaveUnread";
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
): (asked: IAsked) => IAutoMovieResolvedOrder {
  const { roots, ties: bonds } = reads;
  const incident = indexTies(bonds);
  const tied = new Set<number>();
  for (const { reads: inputs } of bonds)
    for (const member of inputs) tied.add(member);
  const wished = prepareWishes(staging);
  const still: ReadonlySet<number> = new Set(
    staging.bodies.flatMap(
      ({ fixed }, body: number): readonly number[] => (fixed
        ? [roots[body]!]
        : []),
    ),
  );
  const leaders: Map<string, ReturnType<typeof prepareLeaders>> = new Map();
  const answers: Map<IAsked["demand"], Map<string, IAutoMovieResolvedOrder>> = new Map();

  return (asked) => {
    const { active, demand, open, rows: kept } = asked;
    let known: Map<string, IAutoMovieResolvedOrder> | undefined = answers.get(
      demand,
    );
    if (known === undefined) answers.set(demand, known = new Map());
    const text: string = `${active.join()}|${kept.join()}|${open === null
      ? "*"
      : open.map(({ body, root, coordinates }): string => `${body}${root ? "r" : "-"}${coordinates.join()}`).join(" ")}`;
    let answer: IAutoMovieResolvedOrder | undefined = known.get(text);
    if (answer === undefined) known.set(text, answer = order(asked));
    return answer;
  };

  function order(
    { active, demand, open: stated, rows: kept }: IAsked,
  ): IAutoMovieResolvedOrder {
    const counted: Int32Array = leaveUnread(
      { staging, reads, active, demand },
      tied,
    );
    const names: string = counted.join();
    let led: ReturnType<typeof prepareLeaders> | undefined = leaders.get(names);
    if (led === undefined)
      leaders.set(names, led = prepareLeaders(staging, counted));
    const { statements, based, ways, leads, shares } = led;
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
      masses: groupMasses(
        staging,
        roots,
        leads,
        ways,
        open,
        new Set<number>(carried.map(({ body }): number => body)),
      ),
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
    const { unknowns, masses } = reads.statements[statement]!;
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
    // What a body carries weighs with it, so a common mass reads the joints of both.
    const loads: readonly number[] = masses.length === 0
      ? []
      : staging.bodies.flatMap((_, body: number): readonly number[] => {
          if (isBorne(body, masses, leading) === false) return [];
          const own: readonly number[] = Array.from(
            { length: roots[body + 1]! - roots[body]! },
            (_one, index: number): number => roots[body]! + index,
          );
          return holders[body] === null ? own : own.slice(1);
        });
    const own: readonly number[] = (moving.length > 0 ? moving.concat(loads) : moving).filter(
      (one: number): boolean => open.has(one),
    );
    const moved: ReadonlySet<number> = new Set<number>(own);
    return {
      statement,
      own: Array.from(moved),
      uses: Array.from(new Set<number>([...read, ...loads])).filter(
        (one: number): boolean => open.has(one) && moved.has(one) === false,
      ),
    };
  }

  /** Whether a body is led, step by step, by one of some others. */
  function isBorne(body: number, by: Int32Array, leading: Int32Array): boolean {
    for (let at: number = body; leading[at]! >= 0;) {
      const [a, b] = staging.statements[leading[at]!]!.frames.slice(0, 2).map(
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

/** What is asked of one staging. */
type IAsked = Omit<AutoMovieKinematicsSolveOrder.IProps, "staging" | "reads">;
