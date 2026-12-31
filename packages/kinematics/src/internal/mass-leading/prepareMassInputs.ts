import type { IAutoMovieResolvedPieces, IAutoMovieResolvedRig } from "@automovie/interface";

import { holdLocks } from "../joint-keeping/holdLocks";
import type { ITimed } from "../leg-solving/ITimed";
import { groupPieces } from "../piece-joining/groupPieces";
import { findPieces } from "../pose-joining/findPieces";
import type { IRootSection } from "../root-carrying/IRootSection";
import { rootSections } from "../root-carrying/rootSections";
import { placesRoot } from "./placesRoot";
import { supportAnchor } from "./supportAnchor";

/** Share the unchanged movement across groups and phases of one mass calculation. */
export function prepareMassInputs(
  timed: ITimed,
  pieces: readonly IAutoMovieResolvedPieces[],
) {
  const { staging, reads } = timed;
  let groups: ReturnType<typeof groupPieces> | undefined;
  let locks: Map<number, ReturnType<typeof holdLocks>[number][]> | undefined;
  let goals: Map<number, number[]> | undefined;
  let candidates: Map<number, number[]> | undefined;
  let roots: Map<number, Map<number, IRootSection>> | undefined;
  let releases: Map<number, number[]> | undefined;
  const rest = new Map<IAutoMovieResolvedRig, Float64Array>();
  const anchors = new Map<ITimed, Map<string, ReturnType<typeof supportAnchor>>>();

  function add(index: Map<number, number[]>, owner: number, number: number): void {
    const list = index.get(owner);
    if (list === undefined) index.set(owner, [number]);
    else if (list.at(-1) !== number) list.push(number);
  }

  function frameGoalsOf(body: number): readonly number[] {
    if (!goals) {
      goals = new Map();
      for (const [number, wish] of staging.statements.entries()) {
        if (wish.statement.type !== "goal" || wish.statement.aim.type !== "frame") continue;
        const own = wish.frames[1];
        if (own?.type === "fixed") {
          if (own.body >= 0 && placesRoot(wish, own.body)) add(goals, own.body, number);
        } else if (own?.type === "derived" && own.rule.type === "mass") {
          for (const member of own.bodies) add(goals, member, number);
        }
      }
    }
    return goals.get(body) ?? [];
  }

  function mayStatementsOf(body: number): readonly number[] {
    if (!candidates) {
      candidates = new Map();
      for (const [number, { may }] of reads.statements.entries())
        for (const one of may) add(candidates, one.body, number);
    }
    return candidates.get(body) ?? [];
  }

  function rootAt(body: number, start: number): IRootSection | undefined {
    if (!roots) {
      roots = new Map();
      for (const section of rootSections(timed, true)) {
        let byStart = roots.get(section.body);
        if (!byStart) roots.set(section.body, byStart = new Map());
        if (!byStart.has(section.interval.start)) byStart.set(section.interval.start, section);
      }
    }
    return roots.get(body)?.get(start);
  }

  function restValuesOf(rig: IAutoMovieResolvedRig): Float64Array {
    let values = rest.get(rig);
    if (!values) rest.set(rig, values = Float64Array.from(rig.coordinates, ({ rest }) => rest));
    return values;
  }

  function releaseCandidatesOf(body: number): readonly number[] {
    if (!releases) {
      releases = new Map();
      for (const [index, { statement, frames }] of staging.statements.entries()) {
        if (statement.type === "relation") {
          for (const frame of frames.slice(0, 2))
            if (frame.type === "fixed") add(releases, frame.body, index);
        } else if (statement.type === "goal" && statement.aim.type === "frame" &&
                   statement.aim.velocity !== undefined) {
          const frame = frames[1];
          if (frame?.type === "fixed" && frame.link === 0) add(releases, frame.body, index);
        }
      }
    }
    return releases.get(body) ?? [];
  }

  function locksAt(second: number): ReturnType<typeof holdLocks> {
    if (!locks) {
      locks = new Map();
      for (const lock of holdLocks(timed, pieces)) {
        const list = locks.get(lock.interval.start);
        if (list) list.push(lock);
        else locks.set(lock.interval.start, [lock]);
      }
    }
    return locks.get(second) ?? [];
  }

  // A preview can suppress findings. Keep its answers separate from the reported pass.
  function anchor(
    source: ITimed, body: number, relation: number, known: number,
  ): ReturnType<typeof supportAnchor> {
    let own = anchors.get(source);
    if (!own) anchors.set(source, own = new Map());
    const key = `${body}/${relation}/${Object.is(known, -0) ? "-0" : known}`;
    const prior = own.get(key);
    if (prior) return prior;
    const result = supportAnchor(source, pieces, body, relation, known);
    own.set(key, result);
    return result;
  }

  return {
    framePieces: findPieces.reader(pieces),
    byBody: () => {
      groups ??= groupPieces(pieces);
      return groups;
    },
    anchor,
    frameGoalsOf,
    mayStatementsOf,
    locksAt,
    restValuesOf,
    releaseCandidatesOf,
    rootAt,
  };
}
