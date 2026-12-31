import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedStaging,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { indexPiecesByBody } from "../least-work/indexPiecesByBody";
import type { IRelationSide } from "./IRelationSide";
import { takeRelationSide } from "./takeRelationSide";

/**
 * Precompute the conservative phase-wide union of link indices read on each body by
 * `preparePhaseContacts` / `preparePhasePlacing`, including direct relation frames,
 * transitive holder chains, `start.in` frames, and detached (`parted`) links across the
 * phase interval and both side boundaries.
 *
 * Returns `undefined` (full sweep for all bodies) whenever any relation uses a `mass` or
 * `delayed` frame, has an unresolved/cyclic dependency, or cannot be proved strictly bounded.
 * Individual bodies with unproven dependencies map to `null` (full sweep for that body).
 */
export function collectPhaseLinks(
  staging: IAutoMovieResolvedStaging,
  pieces: readonly IAutoMovieResolvedPieces[],
  interval: IAutoMovieMotionInterval,
  sidesList: readonly (readonly [IRelationSide, IRelationSide])[],
  byBody: ReadonlyMap<number, readonly IAutoMovieResolvedPieces[]> = indexPiecesByBody(pieces),
): ReadonlyMap<number, Int32Array | null> | undefined {
  const bodyCount: number = staging.bodies.length;
  const needed: Map<number, Set<number>> = new Map();
  const full: Set<number> = new Set();
  const queue: number[] = [];
  const expanded: Set<number> = new Set();
  let fullAll: boolean = false;

  const enqueue = (body: number): void => {
    if (!expanded.has(body)) queue.push(body);
  };

  const addLink = (body: number, link: number): void => {
    if (body < 0 || body >= bodyCount) {
      fullAll = true;
      return;
    }
    const linkCount: number = staging.bodies[body]!.rig.links.length;
    if (link < 0 || link >= linkCount) {
      full.add(body);
      enqueue(body);
      return;
    }
    let set: Set<number> | undefined = needed.get(body);
    if (set === undefined) {
      set = new Set();
      needed.set(body, set);
    }
    set.add(link);
    enqueue(body);
  };

  const markFull = (body: number): void => {
    if (body < 0 || body >= bodyCount) {
      fullAll = true;
      return;
    }
    full.add(body);
    enqueue(body);
  };

  const visitFrame = (
    frame: IAutoMovieResolvedFrame,
    active: Set<IAutoMovieResolvedFrame>,
    fixedBodies: Set<number>,
  ): void => {
    if (fullAll) return;
    if (active.has(frame)) {
      fullAll = true;
      return;
    }
    if (frame.type === "fixed") {
      if (frame.body >= 0) {
        fixedBodies.add(frame.body);
        addLink(frame.body, frame.link);
      }
      return;
    }
    if (frame.type !== "derived") {
      fullAll = true;
      return;
    }
    if (frame.rule.type === "mass" || frame.rule.type === "delayed") {
      fullAll = true;
      return;
    }
    if (frame.rule.type === "held") {
      for (let i: number = 0; i < frame.bodies.length; ++i)
        markFull(frame.bodies[i]!);
      return;
    }
    active.add(frame);
    const childFixed: Set<number> = new Set();
    for (let i: number = 0; i < frame.of.length; ++i)
      visitFrame(frame.of[i]!, active, childFixed);
    active.delete(frame);
    for (const body of childFixed) fixedBodies.add(body);
    for (let i: number = 0; i < frame.bodies.length; ++i) {
      const body: number = frame.bodies[i]!;
      if (body >= 0 && !childFixed.has(body)) markFull(body);
    }
  };

  for (let i: number = 0; i < sidesList.length && !fullAll; ++i) {
    const [a, b] = sidesList[i]!;
    visitFrame(a.frame, new Set(), new Set());
    if (!a.slides && a.body >= 0) addLink(a.body, a.link);
    visitFrame(b.frame, new Set(), new Set());
    if (!b.slides && b.body >= 0) addLink(b.body, b.link);
  }

  while (!fullAll && queue.length > 0) {
    const body: number = queue.pop()!;
    if (expanded.has(body)) continue;
    expanded.add(body);
    const resolvedBody = staging.bodies[body]!;
    if (resolvedBody.start !== null)
      visitFrame(resolvedBody.start.in, new Set(), new Set());
    const bodyPieces: readonly IAutoMovieResolvedPieces[] =
      byBody.get(body) ?? [];
    for (let p: number = 0; p < bodyPieces.length && !fullAll; ++p) {
      const own: IAutoMovieResolvedPieces = bodyPieces[p]!;
      if (
        own.interval.end < interval.start ||
        own.interval.start > interval.end
      )
        continue;
      if (own.parted !== undefined && own.parted.length > 0) {
        for (let k: number = 0; k < own.parted.length; ++k)
          addLink(body, own.parted[k]!.link);
      }
      if (own.holder < 0) continue;
      const statement = staging.statements[own.holder];
      if (statement === undefined) {
        fullAll = true;
        break;
      }
      const holderFrames = statement.frames.slice(0, 2);
      for (let f: number = 0; f < holderFrames.length; ++f) {
        const held: IAutoMovieStagingResult<IRelationSide> = takeRelationSide(
          staging,
          holderFrames[f]!,
        );
        if (!held.success) {
          fullAll = true;
          break;
        }
        if (held.value.slides || held.value.body === body) continue;
        if (held.value.body < 0) break;
        addLink(held.value.body, held.value.link);
        break;
      }
    }
  }

  if (fullAll) return undefined;
  const result: Map<number, Int32Array | null> = new Map();
  for (const body of full) result.set(body, null);
  for (const [body, set] of needed) {
    if (full.has(body)) continue;
    const sorted: number[] = Array.from(set).sort(
      (one: number, other: number): number => one - other,
    );
    result.set(body, Int32Array.from(sorted));
  }
  return result;
}
