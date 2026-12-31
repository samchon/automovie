import type {
  IAutoMovieResolvedPieces,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { AutoMovieKinematicsBaseLaying } from "../../services/AutoMovieKinematicsBaseLaying";
import type { AutoMovieKinematicsMotionDemand } from "../../services/AutoMovieKinematicsMotionDemand";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import { answerWith } from "../staged-answers/answerWith";
import { stagedFinding } from "../staged-motion/stagedFinding";
import { prepareWeights } from "../tree-sweep/prepareWeights";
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
  {
    staging,
    schedule,
    carried,
    tracks = [],
    demand,
    instants = [],
  }: AutoMovieKinematicsBaseLaying.IProps & {
    readonly demand?: AutoMovieKinematicsMotionDemand.IDemand | null;
  },
  curves?: IKeyedCurves,
): IAutoMovieStagingResult<readonly IAutoMovieResolvedPieces[], readonly IAutoMovieResolvedPieces[]> {
  const findings: StagedFinding[] = [];
  // Its owner recalls this pass by its input, so the pass weighs for itself and once for all roots.
  const weigh: ReturnType<typeof prepareWeights> = prepareWeights();
  const bases: number[][] = staging.bodies.map((): number[] => []);
  for (const [number, { statement, bodies }] of staging.statements.entries())
    if (statement.type === "base") bases[bodies[0]!]!.push(number);
  const ways: IAutoMovieResolvedPieces[][] = staging.bodies.map(
    (): IAutoMovieResolvedPieces[] => [],
  );
  for (const way of carried) ways[way.body]!.push(way);

  // One piece per body. Each root reads only the pieces it waits for,
  // including the holders of those bodies. When a demand is supplied, lay only
  // the demanded bodies and their transitive root-frame dependencies.
  const count: number = staging.bodies.length;
  const pieces: IAutoMovieResolvedPieces[] = new Array(count);
  const dependencies: (ReadonlySet<number> | undefined)[] = new Array(count);
  const inDegree: Int32Array = new Int32Array(count);
  const dependents: number[][] = Array.from({ length: count }, (): number[] => []);
  const remaining: Uint8Array = new Uint8Array(count);
  const ready: number[] = [];
  const waitsOf = (body: number): ReadonlySet<number> => {
    const existing = dependencies[body];
    if (existing !== undefined) return existing;
    const waits: ReadonlySet<number> = bases[body]!.length === 0
      ? new Set<number>()
      : rootBodies(staging, bases[body]!, ways, body);
    dependencies[body] = waits;
    return waits;
  };
  const secondOf = (moment: number): number => (schedule.seconds[moment]! < Infinity
    ? schedule.seconds[moment]!
    : schedule.seconds[1]!);

  const needRoot: Uint8Array | null = demand ? new Uint8Array(count) : null;
  // `undefined` = body skipped, `null` = all coordinates needed, `Set` = specific coordinates needed.
  const needCoords: (Set<number> | null | undefined)[] | null = demand ? new Array(count) : null;
  if (needRoot !== null && needCoords !== null) {
    const rootStack: number[] = [];
    for (const { unknown: { body, root, coordinates } } of demand!.unknowns) {
      if (body < 0 || body >= count) continue;
      if (root && needRoot[body] === 0) {
        needRoot[body] = 1;
        rootStack.push(body);
      }
      if (coordinates.length > 0 && needCoords[body] !== null) {
        let own = needCoords[body];
        if (own === undefined) {
          own = new Set<number>();
          needCoords[body] = own;
        }
        for (let i = 0; i < coordinates.length; ++i) own.add(coordinates[i]!);
      }
    }
    while (rootStack.length > 0) {
      const body: number = rootStack.pop()!;
      for (const dep of waitsOf(body)) {
        if (dep < 0 || dep >= count) continue;
        // Upstream frame owners can expose any link frame, so lay both their root and coordinates.
        needCoords[dep] = null;
        if (needRoot[dep] === 0) {
          needRoot[dep] = 1;
          rootStack.push(dep);
        }
      }
    }
  }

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
  let leftCount: number = 0;
  for (let body: number = 0; body < count; ++body) {
    const wantsRoot = needRoot === null || needRoot[body] === 1;
    const wantsCoords = needCoords === null ? null : needCoords[body];
    if (!wantsRoot && wantsCoords === undefined) {
      const entry = staging.bodies[body]!;
      pieces[body] = skippedPiece(entry, body, secondOf(entry.from), secondOf(entry.to));
      continue;
    }
    remaining[body] = 1;
    ++leftCount;
    if (!wantsRoot) {
      // Coordinate-only demand never needs root-frame dependency ordering.
      inDegree[body] = 0;
      pushHeap(body);
      continue;
    }
    const waits: ReadonlySet<number> = waitsOf(body);
    let deg: number = 0;
    for (const dep of waits) {
      if (dep < 0 || dep >= count) continue;
      ++deg;
      if (dep !== body) dependents[dep]!.push(body);
    }
    inDegree[body] = deg;
    if (deg === 0) pushHeap(body);
  }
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
    for (const parent of dependencies[body] ?? []) {
      const piece = pieces[parent];
      // A cycle leaves one root without the frame it named.
      if (piece !== undefined) before.push(piece);
    }
    const only = needRoot === null
      ? undefined
      : {
          root: needRoot[body] === 1,
          coordinates: needCoords![body] === undefined ? new Set<number>() : needCoords![body]!,
        };
    pieces[body] = layBody(
      { staging, schedule, pieces: before, tracks, weigh, instants },
      body,
      bases[body]!,
      ways[body]![0] ?? null,
      findings,
      curves,
      only,
    );
  }
  return answerWith(pieces, findings);
}

/** Keep an unread body in its slot. Only a reader of its rest row needs the rig. */
function skippedPiece(
  entry: AutoMovieKinematicsBaseLaying.IProps["staging"]["bodies"][number],
  body: number,
  startSecond: number,
  endSecond: number,
): IAutoMovieResolvedPieces {
  let coordinates: null[] | undefined;
  let still: Float64Array | undefined;
  return {
    body,
    interval: { start: startSecond, end: endSecond },
    holder: -1,
    place: null,
    attitude: null,
    get coordinates() {
      coordinates ??= new Array<null>(entry.rig.coordinates.length).fill(null);
      return coordinates;
    },
    get still() {
      still ??= entry.start
        ? entry.start.values.slice()
        : Float64Array.from(entry.rig.coordinates, ({ rest }) => rest);
      return still;
    },
  };
}
