import type { IAutoMovieStagingOpponentLimit } from "@automovie/interface";

import type { StagedFinding } from "../staged-answers/StagedFinding";
import type { IAskedRange } from "../statement-measuring/IAskedRange";
import type { IComparedRow } from "../statement-measuring/IComparedRow";
import type { IMeasuringScene } from "../statement-measuring/IMeasuringScene";
import type { ISolidGap } from "../statement-measuring/ISolidGap";
import { bodyOfSolid } from "../statement-measuring/bodyOfSolid";
import { boundSolids } from "../statement-measuring/boundSolids";
import { readSolids } from "../statement-measuring/readSolids";
import { AT_BOUND } from "./AT_BOUND";
import type { IPoseProblem } from "./IPoseProblem";
import type { IPoseRow } from "./IPoseRow";
import { poseRow } from "./poseRow";
import { weightOf } from "./weightOf";

/** World-placed bounding sphere of one solid link for conservative distance proofs. */
interface IWorldBall {
  readonly body: number;
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly r: number;
}

/**
 * The rows of all pairs of solids, from the places of one pose.
 *
 * A pair keeps its gap and the slack above it. Where a statement bounds the distance of two
 * bodies, pairs that are proven by bounding spheres to satisfy their lower bound with full
 * step margin, to be strictly farther than another pair's upper bound (non-nearest), and to
 * have no missing-body diagnostic or `inside` demand skip exact narrowphase; all remaining
 * pairs are read exactly so the nearest distance and ties are preserved. Any other pair that
 * is farther from its gap than one step can bring it gives no row in this round.
 */
export function pairRows(
  { props, ground, statements, bodies, freedoms }: IPoseProblem,
  scene: IMeasuringScene,
  findings: StagedFinding[],
  read: typeof readSolids = readSolids,
): readonly IRankedRow[] {
  const { solids, staging } = props;
  if (solids === null) return [];
  const { pairs, slack, first } = solids;
  const found: IRankedRow[] = [];
  const add = (row: IComparedRow): void => {
    const { statement, rank, pair } = pairs[row.pair]!;
    if (statement !== null) {
      found.push({
        rank,
        row: poseRow(freedoms, row, {
          statement,
          weight: weightOf(staging, statement),
        }),
      });
      return;
    }
    // Only the shared margin asks for it, so the link stands for it in a report.
    const body: number = bodyOfSolid(first, pair.a);
    const { id, rig } = staging.bodies[body]!;
    const limit: IAutoMovieStagingOpponentLimit = {
      type: "limit",
      body: id,
      part: rig.links[pair.a - first[body]!]!.id,
      field: "margin",
      limit: { value: pair.gap, unit: "m" },
    };
    found.push({ rank, row: poseRow(freedoms, row, { statement: -1, limit }) });
  };
  const gapOf = (pair: number): number => pairs[pair]!.pair.gap;

  const bounded: Map<number, { readonly asked: IAskedRange; readonly tolerance: number }> = new Map();
  for (const number of statements)
    for (const ask of ground.asks.get(number)!)
      if (ask.type === "solids" && ask.asked !== null)
        bounded.set(number, { asked: ask.asked, tolerance: ask.tolerance });
  // Bucket explicit bounded pairs and remaining kept pairs in a single O(P) scan.
  const byBounded: Map<number, number[]> = new Map();
  const kept: number[] = [];
  for (let pair: number = 0; pair < pairs.length; ++pair) {
    const statement: number | null = pairs[pair]!.statement;
    if (statement !== null && bounded.has(statement)) {
      let list: number[] | undefined = byBounded.get(statement);
      if (list === undefined) {
        list = [];
        byBounded.set(statement, list);
      }
      list.push(pair);
    } else {
      kept.push(pair);
    }
  }

  // Lazy world-placed link bounding spheres and per-body reach lookup for hierarchical pruning.
  const reachByBody: Map<number, number> = new Map();
  for (let i: number = 0; i < bodies.length; ++i) {
    const b = bodies[i]!;
    reachByBody.set(b.body, b.reach);
  }
  const ballCache: Map<number, IWorldBall | null> = new Map();
  const ballOf = (solid: number): IWorldBall | null => {
    const cached: IWorldBall | null | undefined = ballCache.get(solid);
    if (cached !== undefined) return cached;
    const body: number = bodyOfSolid(first, solid);
    const swept = body >= 0 ? scene.placing.links[body] : undefined;
    if (body < 0 || swept === undefined || swept === null || first[body]! < 0) {
      ballCache.set(solid, null);
      return null;
    }
    const local: number = solid - first[body]!;
    const ballOff: number = 4 * solid;
    const lx: number = solids.bodies.balls[ballOff]!;
    const ly: number = solids.bodies.balls[ballOff + 1]!;
    const lz: number = solids.bodies.balls[ballOff + 2]!;
    const radius: number = solids.bodies.balls[ballOff + 3]!;
    if (!(radius >= 0 && Number.isFinite(radius))) {
      ballCache.set(solid, null);
      return null;
    }
    const frameOff: number = 7 * local;
    const px: number = swept.frames[frameOff]!;
    const py: number = swept.frames[frameOff + 1]!;
    const pz: number = swept.frames[frameOff + 2]!;
    const qx: number = swept.frames[frameOff + 3]!;
    const qy: number = swept.frames[frameOff + 4]!;
    const qz: number = swept.frames[frameOff + 5]!;
    const qw: number = swept.frames[frameOff + 6]!;
    const tx: number = 2 * (qy * lz - qz * ly);
    const ty: number = 2 * (qz * lx - qx * lz);
    const tz: number = 2 * (qx * ly - qy * lx);
    const world: IWorldBall = {
      body,
      x: px + lx + qw * tx + qy * tz - qz * ty,
      y: py + ly + qw * ty + qz * tx - qx * tz,
      z: pz + lz + qw * tz + qx * ty - qy * tx,
      r: radius,
    };
    ballCache.set(solid, world);
    return world;
  };

  // Batch all exact bounded statement buckets into one deduplicated clearance read per pose,
  // skipping only pairs proven to satisfy (a) lower bound + step margin, (b) non-nearest, and (c) no diagnostic.
  const boundedEntries: {
    readonly own: readonly number[];
    readonly asked: IAskedRange;
    readonly tolerance: number;
  }[] = [];
  const allBounded: number[] = [];
  for (const [number, { asked, tolerance }] of bounded) {
    const rawOwn: readonly number[] = byBounded.get(number) ?? [];
    if (rawOwn.length === 0) continue;
    let own: readonly number[] = rawOwn;
    if (rawOwn.length > 1) {
      const lbs: Float64Array = new Float64Array(rawOwn.length);
      const provable: Uint8Array = new Uint8Array(rawOwn.length);
      const moveMargins: Float64Array = new Float64Array(rawOwn.length);
      let minUB: number = Infinity;
      for (let i: number = 0; i < rawOwn.length; ++i) {
        const pair = pairs[rawOwn[i]!]!.pair;
        if (pair.type !== "apart") continue;
        const bA: IWorldBall | null = ballOf(pair.a);
        const bB: IWorldBall | null = ballOf(pair.b);
        if (bA === null || bB === null) continue;
        const dx: number = bA.x - bB.x;
        const dy: number = bA.y - bB.y;
        const dz: number = bA.z - bB.z;
        const dist: number = Math.sqrt(dx * dx + dy * dy + dz * dz);
        const rSum: number = bA.r + bB.r;
        lbs[i] = dist - rSum;
        const ub: number = dist + rSum;
        if (ub < minUB) minUB = ub;
        provable[i] = 1;
        moveMargins[i] =
          (reachByBody.get(bA.body) ?? 0) + (reachByBody.get(bB.body) ?? 0);
      }
      if (Number.isFinite(minUB)) {
        const keptOwn: number[] = [];
        const baseLower: number = asked.least + slack + AT_BOUND * tolerance;
        const nearestCut: number = minUB + NEAREST_EPSILON;
        for (let i: number = 0; i < rawOwn.length; ++i) {
          if (
            provable[i] === 1 &&
            lbs[i]! > nearestCut &&
            lbs[i]! > baseLower + moveMargins[i]!
          )
            continue;
          keptOwn.push(rawOwn[i]!);
        }
        own = keptOwn;
      }
    }
    for (let i: number = 0; i < own.length; ++i) allBounded.push(own[i]!);
    boundedEntries.push({ own, asked, tolerance });
  }
  if (allBounded.length > 0) {
    const gaps: readonly ISolidGap[] = read(
      scene,
      solids,
      allBounded,
      null,
      findings,
    );
    let cursor: number = 0;
    for (let e: number = 0; e < boundedEntries.length; ++e) {
      const { own, asked, tolerance } = boundedEntries[e]!;
      const stmtGaps: ISolidGap[] = [];
      let ownIdx: number = 0;
      while (cursor < gaps.length && ownIdx < own.length) {
        const gap: ISolidGap = gaps[cursor]!;
        while (ownIdx < own.length && own[ownIdx] !== gap.pair) ++ownIdx;
        if (ownIdx < own.length && own[ownIdx] === gap.pair) {
          stmtGaps.push(gap);
          ++cursor;
          ++ownIdx;
        }
      }
      boundSolids(stmtGaps, gapOf, asked, slack, tolerance).forEach(add);
    }
  }

  const near: number = slack +
    bodies.reduce((
    most: number,
    { reach },
  ): number => Math.max(most, reach), 0);
  if (kept.length > 0) {
    const close = read(scene, solids, kept, near, findings).filter(
      ({ pair, distance, exact }): boolean => exact || distance <= gapOf(pair) + near,
    );
    boundSolids(close, gapOf, null, slack, staging.staging.tolerance.distance).forEach(
      add,
    );
  }
  return found;
}

/** Strict non-nearest proof margin, metres. */
const NEAREST_EPSILON: number = 1e-9;

/** One row with the stated rank at which it counts. */
interface IRankedRow {
  readonly rank: number;
  readonly row: IPoseRow;
}
