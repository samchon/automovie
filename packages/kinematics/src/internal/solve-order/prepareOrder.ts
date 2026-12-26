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
import { numberUnknowns } from "../staging-reading/numberUnknowns";
import { prepareWays } from "../staging-reading/prepareWays";
import { readSources } from "../staging-reading/readSources";
import type { IRigTie } from "./IRigTie";
import type { IStatementRow } from "./IStatementRow";
import { findCarried } from "./findCarried";
import { findParts } from "./findParts";
import { findShared } from "./findShared";
import { frameBodies } from "./frameBodies";
import { groupMasses } from "./groupMasses";
import { leaveUnread } from "./leaveUnread";
import { prepareLeaders } from "./prepareLeaders";
import { rigTies } from "./rigTies";
import { unknownNumbers } from "./unknownNumbers";

/** What is asked of one staging. */
type IAsked = Omit<AutoMovieKinematicsSolveOrder.IProps, "staging" | "reads">;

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
  const roots: Int32Array = numberUnknowns(staging);
  const still: ReadonlySet<number> = new Set(
    staging.bodies.flatMap(({ fixed }, body: number): readonly number[] => (fixed ? [roots[body]!] : [])),
  );
  const rows: (IReadWays | undefined)[] = [];
  let ties: readonly IRigTie[] | undefined;
  const leaders: Map<string, ReturnType<typeof prepareLeaders>> = new Map();
  const answers: Map<IAsked["demand"], Map<string, IAutoMovieResolvedOrder>> = new Map();

  return (asked) => {
    const { active, demand, open, rows: kept } = asked;
    let known: Map<string, IAutoMovieResolvedOrder> | undefined = answers.get(demand);
    if (known === undefined) answers.set(demand, known = new Map());
    const text: string = `${active.join()}|${kept.join()}|${open === null
      ? "*"
      : open.map(({ body, root, coordinates }): string => `${body}${root ? "r" : "-"}${coordinates.join()}`).join(" ")}`;
    let answer: IAutoMovieResolvedOrder | undefined = known.get(text);
    if (answer === undefined) known.set(text, answer = order(asked));
    return answer;
  };

  function order({ active, demand, open: stated, rows: kept }: IAsked): IAutoMovieResolvedOrder {
    const counted: Int32Array = leaveUnread({ staging, reads, active, demand });
    const names: string = counted.join();
    let led: ReturnType<typeof prepareLeaders> | undefined = leaders.get(names);
    if (led === undefined) leaders.set(names, led = prepareLeaders(staging, counted));
    const { statements, based, ways, leads, shares } = led;
    const bonds: readonly IRigTie[] = ties ??= staging.bodies.flatMap(
      (_, body: number): readonly IRigTie[] => rigTies(staging, roots, body),
    );
    const open: ReadonlySet<number> = stated === null
      ? movable(statements, bonds)
      : new Set<number>(stated.flatMap((one) => unknownNumbers(roots, one)));
    const { carried, holders } = findCarried(staging, roots, led.leaders, open, {
      rows: kept,
      based,
    });
    const walks: ReturnType<typeof prepareWays> = prepareWays(staging, roots, holders);
    const carriers: ReadonlySet<number> = new Set<number>(
      carried.map(({ statement }): number => statement),
    );
    const read: readonly IStatementRow[] = statements.filter((
      one: number,
    ): boolean => carriers.has(one) === false).map(
      (one: number): IStatementRow => readRow(one, open, holders, walks, led.leaders),
    );
    const moving: readonly IStatementRow[] = read.filter(
      ({ own }): boolean => own.length > 0,
    );
    return {
      parts: findParts(
        roots,
        moving,
        bonds.map(({ unknowns }): readonly number[] => unknowns.filter((
          one: number,
        ): boolean => open.has(one))).filter(
          ({ length }): boolean => length > 1,
        ),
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
  }

  /** The unknowns of one statement by their numbers, while nothing is carried. */
  function rowOf(statement: number): IReadWays {
    const known: IReadWays | undefined = rows[statement];
    if (known !== undefined) return known;
    const { unknowns, may } = reads.statements[statement]!;
    const row: IReadWays = {
      reads: new Set<number>(unknowns.flatMap((one) => unknownNumbers(roots, one))),
      may: new Set<number>(may.flatMap((one) => unknownNumbers(roots, one))),
    };
    rows[statement] = row;
    return row;
  }

  /** All that the statements let move, with what a rig moves along. A fixed root stays. */
  function movable(statements: readonly number[], bonds: readonly IRigTie[]): ReadonlySet<number> {
    const all: Set<number> = new Set<number>();
    for (const one of statements)
      for (const unknown of rowOf(one).may) if (!still.has(unknown)) all.add(unknown);
    for (let size: number = -1; size !== all.size;) {
      size = all.size;
      for (const { unknowns, moves } of bonds)
        if (moves && unknowns.some((one: number): boolean => all.has(one)))
          for (const one of unknowns) all.add(one);
    }
    return all;
  }

  /** What a statement may move and only reads, seen through the bodies that are carried. */
  function readRow(
    statement: number,
    open: ReadonlySet<number>,
    holders: ReturnType<typeof findCarried>["holders"],
    walks: ReturnType<typeof prepareWays>,
    leading: Int32Array,
  ): IStatementRow {
    const { unknowns, masses } = reads.statements[statement]!;
    let found: IReadWays = rowOf(statement);
    if (
      unknowns.some(({ body, root }): boolean => root && holders[body] !== null)
    ) {
      const resolved: IAutoMovieResolvedStaging["statements"][number] = staging.statements[statement]!;
      const atoms: readonly ResolvedAtom[] = listAtoms(resolved);
      const walked: IReadWays = walks(readSources(staging, roots, resolved, atoms));
      found =
        { reads: walked.reads, may: limitUnknowns(staging, roots, resolved, atoms, walked.may) };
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
