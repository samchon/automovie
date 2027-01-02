import type {
  IAutoMovieRigCondition,
  IAutoMovieRigCoordinate,
  IAutoMovieRigCoupling,
} from "@automovie/interface";

import type { IAutoMovieGeometryPartCompiled } from "../../model/IAutoMovieGeometryPartCompiled";
import { lawLeaders } from "../articulated-rig/lawLeaders";
import { tableClosureFault } from "../articulated-rig/tableClosureFault";
import type { ModelIssues } from "../model-runtime/ModelIssues";
import { readPartLaw } from "./readPartLaw";

type Path = readonly (string | number)[];
type Law = IAutoMovieGeometryPartCompiled.ILaw;

/**
 * Resolve the couplings of a part-model into the laws and latches that its pose follows.
 *
 * Rejects follower cycles, conflicting drivers (multiple couplings setting one coordinate, or
 * an explicitly `"independent"` joint set as a follower), and `"follower"` joints that no
 * coupling moves. A coupling that a pose alone cannot follow stays in the rig, and one that
 * always binds is told then.
 *
 * @param couplings The couplings in the names of the whole model.
 * @param parentOf The link that carries the link or site of this id, or null for the root.
 * @param balls The joints with three coordinates, whose id alone names none of them.
 * @returns The laws with every leader before its followers, the latches, and the couplings
 *   that the rig keeps.
 */
export function resolvePartCouplings(
  couplings: readonly {
    readonly row: IAutoMovieRigCoupling;
    readonly path: Path;
  }[],
  jointDrives: ReadonlyMap<string, "independent" | "follower" | "passive">,
  explicitDrives: ReadonlyMap<string, "independent" | "follower" | "passive">,
  jointPaths: ReadonlyMap<string, Path>,
  channels: ReadonlyMap<string, IAutoMovieGeometryPartCompiled.IChannel>,
  parentOf: (id: string) => string | null,
  issues: ModelIssues,
  balls: ReadonlySet<string> = new Set(),
): {
  readonly laws: readonly Law[];
  readonly latches: readonly IAutoMovieGeometryPartCompiled.ILatch[];
  readonly rigCouplings: readonly IAutoMovieRigCoupling[];
} {
  /** The law that sets each coordinate, with those that only bound it behind. */
  const laws: Map<string, Law[]> = new Map();
  const lawPaths: Map<string, Path> = new Map();
  const bounds: { readonly law: Law; readonly row: IAutoMovieRigCoupling; readonly path: Path }[] = [];
  const latches: IAutoMovieGeometryPartCompiled.ILatch[] = [];
  const rigCouplings: IAutoMovieRigCoupling[] = [];
  /** Every joint that a coupling moves, in a pose or in the rig alone. */
  const moved: Set<string> = new Set();

  const name = ({ of, axis }: IAutoMovieRigCoordinate): string | null =>
    axis === undefined && !balls.has(of) && (jointDrives.has(of) || channels.has(of)) ? of : null;

  for (const { row, path } of couplings) {
    if (row.type === "latch") {
      const { least, most } = row.free;
      if (least > most) {
        disordered(row.id, "free range", least, most, [...path, "free"]);
        continue;
      }
      const [locked, by] = [name(row.locked), name(row.by)];
      if (locked === null || by === null) keepInRig(row, path);
      else latches.push({ id: row.id, locked, by, free: [least, most] });
      rigCouplings.push(row);
      continue;
    }
    if (row.type === "sum") {
      if (row.range.least > row.range.most) {
        const { least, most } = row.range;
        disordered(row.id, "range", least, most, [...path, "range"]);
        continue;
      }
      let invalidCount: boolean = false;
      for (const [i, term] of row.terms.entries()) {
        if (term.count && !(Number.isSafeInteger(term.factor) && term.factor > 0)) {
          issues.tell(
            "model.assembly",
            "range",
            [...path, "terms", i, "factor"],
            "A counted coupling factor must be a positive safe integer.",
            term.factor,
          );
          invalidCount = true;
        }
      }
      if (invalidCount) continue;
      // With one untransformed term and zero slack the factor cancels.
      // Preserve every closed engagement interval, including both bounds.
      const term = row.terms[0];
      if (
        !row.oneWay &&
        row.while !== undefined &&
        row.while.length > 0 &&
        row.range.least === row.range.most &&
        row.terms.length === 1 &&
        term &&
        term.factor !== 0 &&
        !term.table &&
        !term.times
      ) {
        if (row.at === "engaged") {
          if (row.range.least === 0 && row.range.most === 0) {
            let disorderedGate: boolean = false;
            for (const [i, gate] of row.while.entries()) {
              const { least, most } = gate.range;
              if (least > most) {
                disordered(row.id, "engagement range", least, most, [...path, "while", i, "range"]);
                disorderedGate = true;
              }
            }
            if (disorderedGate) continue;
            const locked: string | null = name(term.coordinate);
            if (locked !== null) pushEngagedLatch(row.id, locked, row.while);
          }
        } else if (row.at === undefined) {
          const holdAt: number = row.range.least / term.factor || 0;
          if (holdAt > -Infinity && holdAt < Infinity) {
            const locked: string | null = name(term.coordinate);
            if (locked !== null && holdsSelfAt(row.while, locked, holdAt))
              pushEngagedLatch(row.id, locked, row.while);
          }
        }
      }
    }
    if (row.type === "table" && row.closed) {
      const fault = tableClosureFault(row, path);
      if (fault) {
        issues.tell("model.assembly", fault.kind, fault.segments, fault.reason, fault.value);
        // The follower has a declared driver. Its invalid table already explains the missing law.
        moved.add(row.follower.of);
        continue;
      }
    }
    const law: Law | null = row.type === "sum" || row.type === "table"
      ? readPartLaw(row, name)
      : null;
    if (law === null) {
      // What binds only at times is a matter of the play, and no pose has a time.
      if (row.type === "loop" || !(row.while || row.at)) keepInRig(row, path);
    } else if (!isExact(law)) bounds.push({ law, row, path });
    else if (laws.has(law.id)) {
      issues.tell(
        "model.assembly",
        "conflict",
        path,
        `Conflicting drivers on coordinate "${law.id}": more than one coupling drives it.`,
        law.id,
      );
      continue;
    } else if (explicitDrives.get(law.id) === "independent") {
      issues.tell(
        "model.assembly",
        "conflict",
        path,
        `Conflicting driver on coordinate "${law.id}": explicitly declared independent yet driven by coupling "${row.id}".`,
        law.id,
      );
      continue;
    } else {
      laws.set(law.id, [law]);
      lawPaths.set(law.id, path);
    }
    for (const joint of followers(row)) moved.add(joint);
    rigCouplings.push(row);
  }

  for (const [jointId, drive] of jointDrives) {
    if (drive === "follower" && !moved.has(jointId)) {
      issues.tell(
        "model.assembly",
        "reference",
        jointPaths.get(jointId) ?? ["joins"],
        `Follower joint "${jointId}" has no coupling law.`,
        jointId,
      );
    }
  }

  for (const id of listCyclic()) laws.delete(id);

  // Keep the coordinates in one dependency order, each leader before those that read it.
  // A bound that agrees with the order needs no search, and another one searches only the
  // coordinates between its two ends. A loop of bounds so costs no walk per bound.
  const followersOf: Map<string, string[]> = new Map();
  const rank: Map<string, number> = new Map();
  /** The ranks in use are within these. */
  let lowest: number = 0;
  let highest: number = -1;
  if (bounds.length > 0) rankCoordinates();

  // Two bounds may name each other, as those of two leaves that overlap do. A pose reads the first.
  for (const { law, row, path } of bounds) {
    const leaders: readonly string[] = lawLeaders(law);
    if (leaders.some((leader) => reads(leader, law.id)))
      keepInRig(row, path);
    else {
      const list: Law[] | undefined = laws.get(law.id);
      if (list) list.push(law);
      else laws.set(law.id, [law]);
      for (const leader of leaders) link(leader, law.id);
    }
  }

  const ordered: Law[] = [];
  const done: Set<string> = new Set();
  for (const id of laws.keys()) order(id);
  return { laws: ordered, latches, rigCouplings };

  function disordered(
    id: string,
    what: string,
    least: number,
    most: number,
    path: Path,
  ): void {
    issues.tell(
      "model.assembly",
      "range",
      path,
      `The ${what} [${least}, ${most}] of the coupling "${id}" is unordered.`,
      least,
    );
  }

  /** Whether all conditions are ordered, named, and pin `locked` to `holdAt`. */
  function holdsSelfAt(
    conditions: readonly IAutoMovieRigCondition[],
    locked: string,
    holdAt: number,
  ): boolean {
    let hasSelf: boolean = false;
    let selfLeast: number = -Infinity;
    let selfMost: number = Infinity;
    for (const gate of conditions) {
      const { least, most } = gate.range;
      if (least > most) return false;
      const by: string | null = name(gate.coordinate);
      if (by === null) return false;
      if (by === locked) {
        hasSelf = true;
        if (least > selfLeast) selfLeast = least;
        if (most < selfMost) selfMost = most;
      }
    }
    return hasSelf && selfLeast === holdAt && selfMost === holdAt;
  }

  /** Emit a single- or multi-condition engaged latch when every gate names a coordinate. */
  function pushEngagedLatch(
    id: string,
    locked: string,
    conditions: readonly IAutoMovieRigCondition[],
  ): void {
    const resolved: IAutoMovieGeometryPartCompiled.ILatchCondition[] = [];
    let primary: number = -1;
    for (const gate of conditions) {
      const by: string | null = name(gate.coordinate);
      if (by === null) return;
      if (primary < 0 && by !== locked) primary = resolved.length;
      resolved.push({ by, range: [gate.range.least, gate.range.most] });
    }
    if (resolved.length === 0) return;
    const mainIndex: number = primary >= 0 ? primary : 0;
    const main: IAutoMovieGeometryPartCompiled.ILatchCondition = resolved[mainIndex]!;
    if (resolved.length === 1) {
      latches.push({ id, locked, by: main.by, engaged: main.range });
      return;
    }
    const also: IAutoMovieGeometryPartCompiled.ILatchCondition[] = [];
    for (let i: number = 0; i < resolved.length; ++i) {
      if (i !== mainIndex) also.push(resolved[i]!);
    }
    latches.push({ id, locked, by: main.by, engaged: main.range, also });
  }

  /** Tell a coupling that a pose does not follow. */
  function keepInRig({ type, id }: IAutoMovieRigCoupling, path: Path): void {
    issues.warn(
      "model.assembly",
      "unsupported",
      path,
      `The ${type} coupling "${id}" holds in the rig alone, because a pose of a part-model does not follow this form of it.`,
      id,
      "Read what it moves from a staging, or state a sum or a table between joints of one axis and channels.",
    );
  }

  /** The coordinates that a coupling moves. A loop moves every joint on the way between its ends. */
  function followers(row: IAutoMovieRigCoupling): readonly string[] {
    switch (row.type) {
      case "sum":
        return row.terms.slice(0, 1).map(({ coordinate }) => coordinate.of);
      case "table":
      case "rod":
      case "swing":
        return [row.follower.of];
      case "loop": {
        const [a, b] = [carriers(row.a), carriers(row.b)];
        const setA: ReadonlySet<string> = new Set(a);
        const setB: ReadonlySet<string> = new Set(b);
        return [...a.filter((id) => !setB.has(id)), ...b.filter((id) => !setA.has(id))];
      }
      case "latch":
        return [];
    }
  }

  function carriers(id: string): readonly string[] {
    const found: string[] = [];
    for (let at: string | null = id; at !== null; at = parentOf(at))
      found.push(at);
    return found;
  }

  /** Rank every coordinate of the acyclic laws after all of its leaders, once. */
  function rankCoordinates(): void {
    const seen: Set<string> = new Set();
    for (const start of laws.keys()) {
      if (seen.has(start)) continue;
      seen.add(start);
      const frames: { readonly id: string; readonly leaders: readonly string[]; next: number }[] = [
        { id: start, leaders: collectLawLeaders(laws.get(start)), next: 0 },
      ];
      while (frames.length > 0) {
        const top = frames[frames.length - 1]!;
        if (top.next < top.leaders.length) {
          const leader: string = top.leaders[top.next++]!;
          append(leader, top.id);
          if (seen.has(leader)) continue;
          seen.add(leader);
          frames.push({ id: leader, leaders: collectLawLeaders(laws.get(leader)), next: 0 });
        } else {
          frames.pop();
          rank.set(top.id, ++highest);
        }
      }
    }
  }

  function append(leader: string, follower: string): void {
    const known: string[] | undefined = followersOf.get(leader);
    if (known === undefined) followersOf.set(leader, [follower]);
    else if (known[known.length - 1] !== follower) known.push(follower);
  }

  /** Whether the value of a coordinate reads that of another one, or is the same one. */
  function reads(id: string, leader: string): boolean {
    if (id === leader) return true;
    const from: number | undefined = rank.get(leader);
    const to: number | undefined = rank.get(id);
    // Every way from a leader to what reads it rises in rank.
    if (from === undefined || to === undefined || to < from) return false;
    if (!followersOf.has(leader)) return false;
    const seen: Set<string> = new Set([leader]);
    const stack: string[] = [leader];
    while (stack.length > 0) {
      for (const next of followersOf.get(stack.pop()!) ?? []) {
        if (next === id) return true;
        if (!seen.has(next) && rank.get(next)! < to) {
          seen.add(next);
          stack.push(next);
        }
      }
    }
    return false;
  }

  /**
   * Add that a follower reads a leader, and restore the order between their ranks.
   *
   * @reference [A dynamic topological sort algorithm for directed acyclic graphs](https://doi.org/10.1145/1187436.1210590)
   */
  function link(leader: string, follower: string): void {
    // A coordinate new to the graph takes the end at which no other one limits it.
    if (!rank.has(follower)) rank.set(follower, ++highest);
    if (!rank.has(leader)) rank.set(leader, --lowest);
    const low: number = rank.get(follower)!;
    const high: number = rank.get(leader)!;
    append(leader, follower);
    if (high < low) return;
    // What reads the follower, and what the leader reads, between the two ranks.
    const after: string[] = reach(follower, (id) => followersOf.get(id) ?? [], (at) => at <= high);
    const before: string[] = reach(leader, (id) => collectLawLeaders(laws.get(id)), (at) => at >= low);
    const byRank = (a: string, b: string): number => rank.get(a)! - rank.get(b)!;
    const moved: string[] = [...before.sort(byRank), ...after.sort(byRank)];
    const slots: number[] = moved.map((id) => rank.get(id)!).sort((a, b) => a - b);
    for (const [index, id] of moved.entries()) rank.set(id, slots[index]!);
  }

  function reach(
    start: string,
    neighbours: (id: string) => readonly string[],
    within: (rank: number) => boolean,
  ): string[] {
    const found: Set<string> = new Set([start]);
    const stack: string[] = [start];
    while (stack.length > 0) {
      for (const next of neighbours(stack.pop()!)) {
        const at: number | undefined = rank.get(next);
        if (at !== undefined && !found.has(next) && within(at)) {
          found.add(next);
          stack.push(next);
        }
      }
    }
    return [...found];
  }

  /** Tell each cycle of the coordinates that others set, and list its members. */
  function listCyclic(): ReadonlySet<string> {
    const state: Map<string, "visiting" | "done"> = new Map();
    const stack: string[] = [];
    const cyclic: Set<string> = new Set();
    const frames: { readonly id: string; readonly leaders: readonly string[]; next: number }[] = [];
    for (const startId of laws.keys()) {
      if (state.has(startId)) continue;
      state.set(startId, "visiting");
      stack.push(startId);
      frames.push({ id: startId, leaders: collectLawLeaders(laws.get(startId)), next: 0 });
      while (frames.length > 0) {
        const top = frames[frames.length - 1]!;
        if (top.next < top.leaders.length) {
          const nextId: string = top.leaders[top.next++]!;
          const nextState = state.get(nextId);
          if (nextState === "done") continue;
          if (nextState === "visiting") {
            const ring: string[] = [...stack.slice(stack.indexOf(nextId)), nextId];
            for (const member of ring) cyclic.add(member);
            issues.tell(
              "model.assembly",
              "cycle",
              lawPaths.get(nextId) ?? ["rig", "couplings"],
              `Follower cycle through ${ring.join(" -> ")}.`,
              nextId,
            );
            continue;
          }
          state.set(nextId, "visiting");
          stack.push(nextId);
          frames.push({ id: nextId, leaders: collectLawLeaders(laws.get(nextId)), next: 0 });
        } else {
          frames.pop();
          stack.pop();
          state.set(top.id, "done");
        }
      }
    }
    return cyclic;
  }

  function order(startId: string): void {
    if (done.has(startId)) return;
    const frames: { readonly id: string; readonly leaders: readonly string[]; next: number }[] = [
      { id: startId, leaders: collectLawLeaders(laws.get(startId)), next: 0 },
    ];
    done.add(startId);
    while (frames.length > 0) {
      const top = frames[frames.length - 1]!;
      if (top.next < top.leaders.length) {
        const leader: string = top.leaders[top.next++]!;
        if (!done.has(leader)) {
          done.add(leader);
          frames.push({ id: leader, leaders: collectLawLeaders(laws.get(leader)), next: 0 });
        }
      } else {
        frames.pop();
        const own: readonly Law[] | undefined = laws.get(top.id);
        if (own) ordered.push(...own);
      }
    }
  }
}

function collectLawLeaders(list: readonly Law[] | undefined): readonly string[] {
  if (!list || list.length === 0) return [];
  if (list.length === 1) return lawLeaders(list[0]!);
  const out: string[] = [];
  for (const law of list) out.push(...lawLeaders(law));
  return out;
}

/** Whether a law sets its coordinate, and leaves it no room. */
function isExact({ slack }: Law): boolean {
  return slack === undefined || (slack[0] !== null && slack[0] === slack[1]);
}
