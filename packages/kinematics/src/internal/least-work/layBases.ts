import type {
  IAutoMovieResolvedPieces,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { AutoMovieKinematicsBaseLaying } from "../../services/AutoMovieKinematicsBaseLaying";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import { answerWith } from "../staged-answers/answerWith";
import { stagedFinding } from "../staged-motion/stagedFinding";
import type { IKeyedCurves } from "./IKeyedCurves";
import { layBody } from "./layBody";
import { rootBodies } from "./rootBodies";

/**
 * Lay the bases of every body, and tell what they miss.
 *
 * A body whose root is stated in a frame of another one is laid behind that one. Where roots
 * follow each other in a circle, the last body of it is laid first, without that frame.
 */
export function layBases(
  { staging, schedule, carried, tracks = [] }: AutoMovieKinematicsBaseLaying.IProps,
  curves?: IKeyedCurves,
): IAutoMovieStagingResult<readonly IAutoMovieResolvedPieces[], readonly IAutoMovieResolvedPieces[]> {
  const findings: StagedFinding[] = [];
  const bases: number[][] = staging.bodies.map((): number[] => []);
  for (const [number, { statement, bodies }] of staging.statements.entries())
    if (statement.type === "base") bases[bodies[0]!]!.push(number);
  const ways: IAutoMovieResolvedPieces[][] = staging.bodies.map(
    (): IAutoMovieResolvedPieces[] => [],
  );
  for (const way of carried) ways[way.body]!.push(way);

  // One piece per body. Each root reads only the pieces it waits for,
  // including the holders of those bodies.
  const count: number = staging.bodies.length;
  const pieces: IAutoMovieResolvedPieces[] = [];
  const dependencies: ReadonlySet<number>[] = [];
  const inDegree: Int32Array = new Int32Array(count);
  const dependents: number[][] = Array.from({ length: count }, (): number[] => []);
  const remaining: Uint8Array = new Uint8Array(count);
  const ready: number[] = [];
  const pushHeap = (value: number): void => {
    ready.push(value);
    let idx: number = ready.length - 1;
    while (idx > 0) {
      const parent: number = (idx - 1) >>> 1;
      if (ready[parent]! <= ready[idx]!) break;
      const tmp: number = ready[parent]!;
      ready[parent] = ready[idx]!;
      ready[idx] = tmp;
      idx = parent;
    }
  };
  const popHeap = (): number => {
    const top: number = ready[0]!;
    const last: number = ready.pop()!;
    if (ready.length > 0) {
      ready[0] = last;
      let idx: number = 0;
      const len: number = ready.length;
      while (true) {
        const left: number = 2 * idx + 1;
        const right: number = left + 1;
        let smallest: number = idx;
        if (left < len && ready[left]! < ready[smallest]!) smallest = left;
        if (right < len && ready[right]! < ready[smallest]!) smallest = right;
        if (smallest === idx) break;
        const tmp: number = ready[idx]!;
        ready[idx] = ready[smallest]!;
        ready[smallest] = tmp;
        idx = smallest;
      }
    }
    return top;
  };
  for (let body: number = 0; body < count; ++body) {
    remaining[body] = 1;
    const waits: ReadonlySet<number> = rootBodies(staging, bases[body]!, ways, body);
    dependencies.push(waits);
    let deg: number = 0;
    for (const dep of waits) {
      if (dep < 0 || dep >= count) continue;
      ++deg;
      if (dep !== body) dependents[dep]!.push(body);
    }
    inDegree[body] = deg;
    if (deg === 0) pushHeap(body);
  }
  let leftCount: number = count;
  while (leftCount > 0) {
    let body: number;
    if (ready.length > 0) {
      body = popHeap();
    } else {
      const namesList: string[] = [];
      let lastRemaining: number = -1;
      for (let b: number = 0; b < count; ++b) {
        if (remaining[b] === 1) {
          namesList.push(staging.bodies[b]!.id);
          lastRemaining = b;
        }
      }
      const names: string = namesList.join(", ");
      findings.push(stagedFinding("AutoMovieKinematicsBaseLaying.lay", {
        kind: "conflict",
        value: names,
        expected: "Roots of which none follows itself",
        reason: `Bases state the roots of these bodies in frames that move with each other or with the body itself: ${names}.`,
        fix: "State one of the roots in the world, or in a frame of a body that follows none of them.",
      }));
      body = lastRemaining;
    }
    remaining[body] = 0;
    --leftCount;
    const deps: readonly number[] = dependents[body]!;
    for (let i: number = 0; i < deps.length; ++i) {
      const next: number = deps[i]!;
      if (remaining[next] === 0) continue;
      const updated: number = inDegree[next]! - 1;
      inDegree[next] = updated;
      if (updated === 0) pushHeap(next);
    }
    const before: IAutoMovieResolvedPieces[] = [];
    for (const parent of dependencies[body]!) {
      const piece = pieces[parent];
      // A cycle leaves one root without the frame it named.
      if (piece !== undefined) before.push(piece);
    }
    pieces[body] = layBody(
      { staging, schedule, pieces: before, tracks },
      body,
      bases[body]!,
      ways[body]![0] ?? null,
      findings,
      curves,
    );
  }
  return answerWith(pieces, findings);
}
