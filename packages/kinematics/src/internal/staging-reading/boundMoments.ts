import type {
  IAutoMovieResolvedBody,
  IAutoMovieResolvedStatement,
  IAutoMovieStagingAddress,
} from "@automovie/interface";

import type { IReading } from "./IReading";
import type { IReadingEntry } from "./IReadingEntry";
import type { IReadingScope } from "./IReadingScope";
import { addDuration } from "./addDuration";
import { choiceMoment } from "./choiceMoment";
import { statementBodyIds } from "./statementBodyIds";

/**
 * Write the bounds that follow from the staging as a whole: every moment lies between its
 * begin and its end, every statement in the time in which its bodies exist, and what a
 * choice causes between the choice and its end. A wish that names no begin of its approach
 * is met later than its bodies begin, else its movement would take no time.
 *
 * A later pass of a cycle until a moment may never run. So nothing asks for its place before
 * an end.
 */
export function boundMoments(
  reading: IReading,
  bodies: readonly IAutoMovieResolvedBody[],
  statements: readonly IAutoMovieResolvedStatement[],
  end: number,
): void {
  const { entries, moments } = reading;
  const openTrie: IOpenPathTrie | null = buildOpenTrie(entries);
  // The pass behind the last one of a cycle only measures the share of a member that is late.
  const beside: ReadonlySet<number> = new Set(
    entries.flatMap(({ cycle }): readonly number[] =>
      cycle !== null && cycle.phase > 0 ? cycle.begins.slice(-1) : [],
    ),
  );
  if (end !== 1) addDuration(reading, null, end, 1, 0, 0);
  addDuration(reading, null, 0, 1, 0);
  for (let moment: number = 2; moment < moments.length; ++moment) {
    addDuration(reading, null, 0, moment, 0);
    if (
      beside.has(moment) === false &&
      isUnsure(moments[moment]!.statement) === false
    )
      addDuration(reading, null, moment, 1, 0);
  }
  // A body whose change nobody has taken yet begins at the end. It has no time that could bound anything.
  const present: readonly IAutoMovieResolvedBody[] = bodies.filter(
    ({ from }): boolean => from !== 1,
  );
  for (const { from, to } of present)
    addDuration(reading, null, from, to, from === 0 && to === 1 ? 0 : reading.staging.tolerance.time);
  const limited: readonly IAutoMovieResolvedBody[] = present.filter(
    ({ from, to }): boolean => from !== 0 || to !== 1,
  );
  // Zero-offset union-find over already-recorded `[0, 0]` durations and aliases so moments tied
  // to a body's begin (e.g. `act`'s `after("begin", STAGE_START, 0)`) are recognized as one moment.
  const zeroParent: Int32Array = Int32Array.from(
    { length: moments.length },
    (_, i: number): number => i,
  );
  const findZero = (m: number): number => {
    let root: number = m;
    for (;;) {
      const parent: number = zeroParent[root]!;
      if (parent === root) break;
      root = parent;
    }
    let cur: number = m;
    while (cur !== root) {
      const next: number = zeroParent[cur]!;
      zeroParent[cur] = root;
      cur = next;
    }
    return root;
  };
  const uniteZero = (a: number, b: number): void => {
    const ra: number = findZero(a);
    const rb: number = findZero(b);
    if (ra !== rb) zeroParent[rb] = ra;
  };
  for (const [alias, target] of reading.named) uniteZero(alias, target);
  const bySecond: Map<number, number> = new Map([[0, 0]]);
  for (let m: number = 1; m < moments.length; ++m) {
    const s: number | null = moments[m]!.second;
    if (s === null) continue;
    const prev: number | undefined = bySecond.get(s);
    if (prev === undefined) bySecond.set(s, m);
    else uniteZero(prev, m);
  }
  for (const { from, to, least, most } of reading.durations)
    if (least === 0 && most === 0) uniteZero(from, to);
  for (const entry of entries) {
    const { node, number, address } = entry;
    if (node.type === "choice") boundChoice(entry);
    if (node.type === "goal" && node.approach?.from === undefined)
      boundArrival(entry);
    if (
      number < 0 ||
      limited.length === 0 ||
      node.type === "replace" ||
      node.type === "manner"
    )
      continue;
    const { from, to } = statements[number]!;
    const ids: ReadonlySet<string> = statementBodyIds(entry);
    const unsure: boolean = isUnsure(address);
    for (const body of limited) {
      if (ids.has(body.id) === false) continue;
      if (body.from !== 0) addDuration(reading, null, body.from, from, 0);
      if (body.to !== 1 && unsure === false)
        addDuration(reading, null, to, body.to, 0);
    }
  }

  function isUnsure(address: IAutoMovieStagingAddress | null): boolean {
    if (openTrie === null || address === null) return false;
    const { path, passes } = address;
    let atPath: IOpenPathTrie | undefined = openTrie;
    for (let i: number = 0; ; ++i) {
      if (atPath.passes !== null) {
        let atPass: IOpenPassTrie | undefined = atPath.passes;
        for (let j: number = 0; j < passes.length; ++j) {
          if (atPass.open && passes[j]! > 0) return true;
          atPass = atPass.children.get(passes[j]!);
          if (atPass === undefined) break;
        }
      }
      if (i === path.length) break;
      atPath = atPath.children.get(path[i]!);
      if (atPath === undefined) break;
    }
    return false;
  }

  function boundArrival(entry: IReadingEntry): void {
    const { from }: IAutoMovieResolvedStatement = statements[entry.number]!;
    const ids: ReadonlySet<string> = statementBodyIds(entry);
    const begins: ReadonlySet<number> = new Set(
      present.flatMap((body): readonly number[] => (ids.has(body.id)
        ? [body.from]
        : [])),
    );
    // What is there from the begin of the staging has moved to a body that comes later.
    for (const begin of begins.has(0) ? [0] : begins)
      if (isOneMoment(begin, from) === false)
        addDuration(reading, entry.address, begin, from, reading.staging.tolerance.time);
  }

  /** Whether two moments are one by their names, zero-offset ties, or stated seconds. */
  function isOneMoment(first: number, other: number): boolean {
    if (findZero(first) === findZero(other)) return true;
    const [one, two] = [
      reading.named.get(first) ?? first,
      reading.named.get(other) ?? other,
    ];
    const second: number | null = secondOf(one);
    return one === two || (second !== null && second === secondOf(two));
  }

  function secondOf(moment: number): number | null {
    return moment === 0 ? 0 : moments[moment]!.second;
  }

  function boundChoice(choice: IReadingEntry): void {
    const { address, moment } = choice;
    const begin: number = choiceMoment(reading, choice);
    addDuration(reading, address, begin, moment, 0);
    walkInside(choice.inside, address, begin, moment);
  }

  function walkInside(
    scopes: readonly IReadingScope[],
    address: IAutoMovieStagingAddress,
    begin: number,
    moment: number,
  ): void {
    for (let i: number = 0; i < scopes.length; ++i) {
      for (const inner of scopes[i]!.entries.values()) {
        if (inner.number >= 0) {
          const { from, to } = statements[inner.number]!;
          // A condition may ask about what was before, and a manner changes nothing by itself.
          if (inner.node.type !== "condition" && inner.node.type !== "manner")
            addDuration(reading, address, begin, from, 0);
          addDuration(reading, address, to, moment, 0);
        }
        if (inner.inside.length > 0)
          walkInside(inner.inside, address, begin, moment);
      }
    }
  }
}

interface IOpenPassTrie {
  readonly children: Map<number, IOpenPassTrie>;
  open: boolean;
}

interface IOpenPathTrie {
  readonly children: Map<string, IOpenPathTrie>;
  passes: IOpenPassTrie | null;
}

function buildOpenTrie(entries: readonly IReadingEntry[]): IOpenPathTrie | null {
  let root: IOpenPathTrie | null = null;
  for (let i: number = 0; i < entries.length; ++i) {
    const entry: IReadingEntry = entries[i]!;
    if (entry.node.type !== "cycle" || entry.open === false) continue;
    if (root === null) root = { children: new Map(), passes: null };
    let atPath: IOpenPathTrie = root;
    const { path, passes } = entry.address;
    for (let p: number = 0; p < path.length; ++p) {
      const segment: string = path[p]!;
      let next: IOpenPathTrie | undefined = atPath.children.get(segment);
      if (next === undefined) {
        next = { children: new Map(), passes: null };
        atPath.children.set(segment, next);
      }
      atPath = next;
    }
    if (atPath.passes === null) atPath.passes = { children: new Map(), open: false };
    let atPass: IOpenPassTrie = atPath.passes;
    for (let k: number = 0; k < passes.length; ++k) {
      const pass: number = passes[k]!;
      let next: IOpenPassTrie | undefined = atPass.children.get(pass);
      if (next === undefined) {
        next = { children: new Map(), open: false };
        atPass.children.set(pass, next);
      }
      atPass = next;
    }
    atPass.open = true;
  }
  return root;
}
