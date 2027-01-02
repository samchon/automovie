import type { IAutoMovieStagingOpponentLimit } from "@automovie/interface";

import type { StagedFinding } from "../staged-answers/StagedFinding";
import type { IAskedRange } from "../statement-measuring/IAskedRange";
import type { IComparedRow } from "../statement-measuring/IComparedRow";
import type { IMeasuringScene } from "../statement-measuring/IMeasuringScene";
import type { ISolidGap } from "../statement-measuring/ISolidGap";
import { prepareSolidOwners } from "../statement-measuring/prepareSolidOwners";
import { boundSolids } from "../statement-measuring/boundSolids";
import { readSolids } from "../statement-measuring/readSolids";
import { AT_BOUND } from "./AT_BOUND";
import { DIRECT_STEPS } from "./DIRECT_STEPS";
import type { IPoseProblem } from "./IPoseProblem";
import type { IPoseRow } from "./IPoseRow";
import type { IPoseState } from "./IPoseState";
import { MET } from "./MET";
import { holdColumns } from "./holdColumns";
import { poseRow } from "./poseRow";
import { stillSolid } from "./stillSolid";
import { weightOf } from "./weightOf";

/**
 * The rows of all pairs of solids, from the places of one pose.
 *
 * A pair keeps its gap and the slack above it. Where a statement bounds the distance of two
 * bodies, all of its pairs are read in order by default. When `prunedOut` is provided (during
 * inner pose search), pairs proven by world-space bounding spheres and exact link kinematics to
 * be strictly non-nearest and strictly slack across a full solver step skip exact narrowphase
 * and are recorded in `prunedOut` so `answerPose` preserves every ordered public answer. A pair that
 * only its surfaces prove to be so is read up to that proof and gets no derivative.
 * Any other pair that is farther from its gap than one step can bring it gives no row in this round.
 *
 * Where a solid meeting names the side whose motion changes, a row has no slope in the unknowns that move the solid of
 * the other side, and one of a meeting that changes neither is left out.
 */
export function pairRows(
  { props, ground, statements, bodies, freedoms, work, keptClearance }: IPoseProblem,
  scene: IMeasuringScene,
  findings: StagedFinding[],
  prunedOut?: IPoseState.IPrunedPair[],
): readonly IRankedRow[] {
  const { solids, staging } = props;
  if (solids === null) return [];
  const { pairs, slack, first } = solids;
  const owner = (scene.clearance?.solids === solids ? scene.clearance.owner : undefined) ??
    prepareSolidOwners(solids);
  const found: IRankedRow[] = [];
  /** Unknowns that move the solid of a pair which its meeting leaves as it is, or `null` where the pair stays. */
  const heldBy = (statement: number, pair: { readonly a: number; readonly b: number }): readonly number[] | null => {
    const still: number | null = stillSolid(staging.statements[statement]!, staging.bodies, first, owner, pair);
    if (still === null) return null;
    if (still < 0) return [];
    const body: number = owner(still);
    const own = columnsOf(body);
    const moves: Float64Array | undefined = own && readMoves(body, still - first[body]!);
    if (own === undefined || moves === undefined) return [];
    const stride: number = moves.length / 6;
    const held: number[] = [];
    for (let i: number = 0; i < own.freedoms.length; ++i) {
      const column: number = own.freedoms[i]!;
      for (let k: number = 0; k < 6; ++k)
        if (moves[k * stride + column] !== 0) {
          held.push(own.first + i);
          break;
        }
    }
    return held;
  };
  const add = (row: IComparedRow): void => {
    const { statement, rank, pair } = pairs[row.pair]!;
    if (statement !== null) {
      const held: readonly number[] | null = heldBy(statement, pair);
      if (held === null) return;
      found.push({
        rank,
        row: holdColumns(poseRow(freedoms, row, {
          statement,
          weight: weightOf(staging, statement),
        }), held),
      });
      return;
    }
    // Only the shared margin asks for it, so the link stands for it in a report.
    const body: number = owner(pair.a);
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
  const keptGap = (pair: number): number => {
    const reserve = pairs[pair]!.contactReserve;
    return gapOf(pair) + (reserve !== undefined && reserve > 0 && reserve < slack ? reserve : slack);
  };

  const bounded: Map<number, { readonly asked: IAskedRange; readonly tolerance: number }> = new Map();
  for (const number of statements)
    for (const ask of ground.asks.get(number)!)
      if (ask.type === "solids" && ask.asked !== null)
        bounded.set(number, { asked: ask.asked, tolerance: ask.tolerance });
  // Bucket explicit bounded pairs and remaining kept pairs in a single O(P) scan.
  const byBounded: Map<number, number[]> = new Map();
  const kept: number[] = [];
  for (let pair: number = 0; pair < pairs.length; ++pair) {
    work?.debit("operations");
    const statement: number | null = pairs[pair]!.statement;
    if (statement !== null && bounded.has(statement)) {
      let list: number[] | undefined = byBounded.get(statement);
      if (list === undefined) {
        list = [];
        byBounded.set(statement, list);
      }
      list.push(pair);
    } else if (
      statement === null ||
      staging.statements[statement]?.statement.type !== "goal"
    ) {
      kept.push(pair);
    }
  }

  // Call-local world-space bounding spheres and exact per-link kinematic step bounds
  // (populated lazily only when search-time pruning is requested).
  const ballCache: Map<number, IWorldBall | null> = new Map();
  const ballOf = (solid: number): IWorldBall | null => {
    const cached: IWorldBall | null | undefined = ballCache.get(solid);
    if (cached !== undefined) return cached;
    const body: number = owner(solid);
    const firstStart: number | undefined = body >= 0 ? first[body] : undefined;
    const swept = body >= 0 ? scene.placing.links[body] : undefined;
    const linkInfo = solids.bodies.links[solid];
    const ballOff: number = 4 * solid;
    if (
      body < 0 ||
      firstStart === undefined ||
      firstStart < 0 ||
      swept === undefined ||
      swept === null ||
      linkInfo === undefined ||
      linkInfo.solids.length === 0 ||
      ballOff + 4 > solids.bodies.balls.length
    ) {
      ballCache.set(solid, null);
      return null;
    }
    const local: number = solid - firstStart;
    const frameOff: number = 7 * local;
    if (local < 0 || frameOff + 7 > swept.frames.length) {
      ballCache.set(solid, null);
      return null;
    }
    const lx: number = solids.bodies.balls[ballOff]!;
    const ly: number = solids.bodies.balls[ballOff + 1]!;
    const lz: number = solids.bodies.balls[ballOff + 2]!;
    const radius: number = solids.bodies.balls[ballOff + 3]!;
    const px: number = swept.frames[frameOff]!;
    const py: number = swept.frames[frameOff + 1]!;
    const pz: number = swept.frames[frameOff + 2]!;
    const qx: number = swept.frames[frameOff + 3]!;
    const qy: number = swept.frames[frameOff + 4]!;
    const qz: number = swept.frames[frameOff + 5]!;
    const qw: number = swept.frames[frameOff + 6]!;
    // A solid without an end has no ball around it.
    if (radius === Infinity) {
      ballCache.set(solid, null);
      return null;
    }
    const tx: number = 2 * (qy * lz - qz * ly);
    const ty: number = 2 * (qz * lx - qx * lz);
    const tz: number = 2 * (qx * ly - qy * lx);
    const dcx: number = lx + qw * tx + qy * tz - qz * ty;
    const dcy: number = ly + qw * ty + qz * tx - qx * tz;
    const dcz: number = lz + qw * tz + qx * ty - qy * tx;
    const world: IWorldBall = {
      body,
      local,
      x: px + dcx,
      y: py + dcy,
      z: pz + dcz,
      dcx,
      dcy,
      dcz,
      r: radius,
    };
    ballCache.set(solid, world);
    return world;
  };

  let columnsByBody = scene.columnsByBody;
  const columnsOf = (body: number): IMeasuringScene.IColumns | undefined => {
    if (columnsByBody === undefined) {
      const byBody: (IMeasuringScene.IColumns | undefined)[] = [];
      for (const column of scene.columns) byBody[column.body] = column;
      columnsByBody = byBody;
    }
    return columnsByBody[body];
  };
  // A step bound and a distance derivative use the same sweep. Keep its
  // original columns only for the links asked for in this call.
  const byBody = new Map<number, Map<number, Float64Array>>();
  const readMoves = (body: number, link: number): Float64Array | undefined => {
    let links = byBody.get(body);
    const known = links?.get(link);
    if (known !== undefined) return known;
    const columns = scene.moves.get(body)?.get(link);
    if (columns === undefined) return undefined;
    if (links === undefined) {
      links = new Map();
      byBody.set(body, links);
    }
    links.set(link, columns);
    return columns;
  };
  const moveBoundCache: Map<number, number> = new Map();
  const moveBoundOf = (solid: number, ball: IWorldBall): number => {
    const cached: number | undefined = moveBoundCache.get(solid);
    if (cached !== undefined) return cached;
    const own = columnsOf(ball.body);
    if (own === undefined || own.freedoms.length === 0) {
      moveBoundCache.set(solid, 0);
      return 0;
    }
    const moves: Float64Array | undefined = readMoves(ball.body, ball.local);
    if (moves === undefined || moves.length < 6 || moves.length % 6 !== 0) {
      moveBoundCache.set(solid, Infinity);
      return Infinity;
    }
    const stride: number = moves.length / 6;
    let total: number = 0;
    for (let i: number = 0; i < own.freedoms.length; ++i) {
      const freedomIdx: number = own.freedoms[i]!;
      const unknownIdx: number = own.first + i;
      const freedom: IPoseProblem.IFreedom | undefined = freedoms[unknownIdx];
      if (freedom === undefined || freedomIdx < 0 || freedomIdx >= stride) {
        moveBoundCache.set(solid, Infinity);
        return Infinity;
      }
      const vx: number = moves[freedomIdx]!;
      const vy: number = moves[stride + freedomIdx]!;
      const vz: number = moves[2 * stride + freedomIdx]!;
      const ox: number = moves[3 * stride + freedomIdx]! * RADIAN;
      const oy: number = moves[4 * stride + freedomIdx]! * RADIAN;
      const oz: number = moves[5 * stride + freedomIdx]! * RADIAN;
      const pvx: number = vx + (oy * ball.dcz - oz * ball.dcy);
      const pvy: number = vy + (oz * ball.dcx - ox * ball.dcz);
      const pvz: number = vz + (ox * ball.dcy - oy * ball.dcx);
      const vCenter: number = Math.sqrt(pvx * pvx + pvy * pvy + pvz * pvz);
      const omegaNorm: number = Math.sqrt(ox * ox + oy * oy + oz * oz);
      const speed: number = vCenter + omegaNorm * ball.r;
      const stepFactor: number =
        freedom.kind === "shift" || freedom.kind === "slide"
          ? DIRECT_STEPS.shift
          : DIRECT_STEPS.turn;
      const maxDelta: number = freedom.scale * freedom.step * stepFactor;
      total += speed * maxDelta;
    }
    const bound: number = total * (1 + FP_EPSILON);
    moveBoundCache.set(solid, bound);
    return bound;
  };

  // Batch all exact bounded statement buckets into one deduplicated clearance read per pose.
  const pairKey = (
    pair: NonNullable<typeof solids>["pairs"][number]["pair"],
  ): string =>
    pair.type === "inside"
      ? `inside:${pair.a}:${pair.b}`
      : `apart:${pair.a <= pair.b ? `${pair.a}:${pair.b}` : `${pair.b}:${pair.a}`}`;
  const boundedMost: Map<
    string,
    {
      readonly most: number;
      readonly tolerance: number;
      row?: number;
      earlier?: number[];
      solidRank?: number;
      interior?: number;
    }
  > = new Map();
  /** Metres that one step can bring a solid. One without an end that moves can come from anywhere. */
  const stepOf = (solid: number): number => {
    const ball: IWorldBall | null = ballOf(solid);
    if (ball !== null) return moveBoundOf(solid, ball);
    const body: number = owner(solid);
    return columnsOf(body) === undefined ? 0 : Infinity;
  };
  /** Metres beside its gap beyond which no bounded pair asks for anything behind any step, or infinite where every distance is needed. */
  let cutoff: number = prunedOut === undefined ? Infinity : 0;
  const reaches = prunedOut && new Map<number, number>();
  const beyond = (pair: number, distance: number): boolean => {
    const reach = reaches?.get(pair) ?? Infinity;
    return distance > reach + FP_EPSILON * (1 + Math.abs(reach) + Math.abs(distance));
  };
  const boundedEntries: {
    readonly number: number;
    readonly own: readonly number[];
    readonly asked: IAskedRange;
    readonly tolerance: number;
  }[] = [];
  const allBounded: number[] = [];
  for (const [number, { asked, tolerance }] of bounded) {
    const rawOwn: readonly number[] = byBounded.get(number) ?? [];
    if (rawOwn.length === 0) continue;
    if (asked.most < Infinity) {
      for (let i: number = 0; i < rawOwn.length; ++i) {
        if (pairs[rawOwn[i]!]!.selected) continue;
        const key: string = pairKey(pairs[rawOwn[i]!]!.pair);
        const prev = boundedMost.get(key);
        if (
          prev === undefined ||
          asked.most < prev.most ||
          (asked.most === prev.most && tolerance < prev.tolerance)
        )
          boundedMost.set(key, { most: asked.most, tolerance });
      }
    }
    let own: readonly number[] = rawOwn;
    /** Metres that the nearest pair is apart at most, where the greatest value of the statement holds for it. */
    let nearest: number = asked.most < Infinity ? Infinity : -Infinity;
    if (prunedOut !== undefined) {
      const lbs: Float64Array = new Float64Array(rawOwn.length);
      const provable: Uint8Array = new Uint8Array(rawOwn.length);
      const ballsA: (IWorldBall | null)[] = new Array(rawOwn.length);
      const ballsB: (IWorldBall | null)[] = new Array(rawOwn.length);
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
        const fpMargin: number = FP_EPSILON * (1 + dist + rSum);
        lbs[i] = dist - rSum - fpMargin;
        provable[i] = 1;
        ballsA[i] = bA;
        ballsB[i] = bB;
        minUB = Math.min(minUB, dist + rSum + fpMargin);
      }
      const needsNearest: boolean = asked.most < Infinity;
      const canPrune: boolean = !needsNearest || minUB < Infinity;
      if (canPrune) {
        const hasLower: boolean = asked.least > -Infinity;
        const baseLower: number = hasLower
          ? asked.least + slack + AT_BOUND * tolerance
          : -Infinity;
        if (needsNearest) nearest = minUB;
        const keptOwn: number[] = [];
        for (let i: number = 0; i < rawOwn.length; ++i) {
          const pairIdx: number = rawOwn[i]!;
          if (provable[i] === 1 && lbs[i]! > nearest) {
            if (!hasLower) {
              prunedOut.push({
                rank: pairs[pairIdx]!.rank,
                statement: number,
                pair: pairIdx,
              });
              continue;
            }
            if (lbs[i]! > baseLower) {
              const pair = pairs[pairIdx]!.pair;
              if (
                lbs[i]! >
                  baseLower + moveBoundOf(pair.a, ballsA[i]!) + moveBoundOf(pair.b, ballsB[i]!)
              ) {
                prunedOut.push({
                  rank: pairs[pairIdx]!.rank,
                  statement: number,
                  pair: pairIdx,
                });
                continue;
              }
            }
          }
          keptOwn.push(pairIdx);
        }
        own = keptOwn;
      }
    }
    if (own.length === 0) continue;
    for (let i: number = 0; i < own.length; ++i) allBounded.push(own[i]!);
    boundedEntries.push({ number, own, asked, tolerance });
    // A pair that one step cannot bring to the least value, and that is not the nearest one, needs no more than a proof
    // of that. So it gets no derivative. A greatest value alone needs the derivative of its nearest pair only, which a
    // reading without a cutoff finds.
    if (asked.least === -Infinity) cutoff = Infinity;
    else if (reaches) for (let i: number = 0; i < own.length; ++i) {
      const { pair } = pairs[own[i]!]!;
      const reach = Math.max(
        asked.least + slack + AT_BOUND * tolerance + stepOf(pair.a) + stepOf(pair.b),
        nearest,
      );
      // A pair without a cutoff, such as one inside another, still has its own reach.
      reaches.set(own[i]!, reach);
      cutoff = pair.type === "inside" ? Infinity : Math.max(cutoff, reach - pair.gap);
    }
  }
  let shared: readonly ISolidGap[] | null = null;
  if (allBounded.length > 0) {
    const before: number = findings.length;
    let gaps: readonly ISolidGap[] = readSolids(
      scene,
      solids,
      allBounded,
      cutoff === Infinity ? null : cutoff,
      findings,
      undefined,
      readMoves,
      reaches ? beyond : undefined,
    );
    if (reaches) {
      if (findings.length > before) {
        // Beside a pair that has no distance, a far one could not be told from it.
        findings.length = before;
        gaps =
          readSolids(scene, solids, allBounded, null, findings, undefined, readMoves);
      } else {
        // A distance over a drawn ground can miss, so only its lower bound proves that a pair is far.
        // One inside another stays, because the best of its outer links is chosen from all of them.
        gaps = gaps.filter(({ pair, distance, reading, exact, inner, beyond: far }) =>
          exact ? !far || inner !== undefined : (reading?.near ?? distance) < gapOf(pair) + cutoff);
        let there: number = 0;
        for (const { number, own } of boundedEntries)
          for (const pair of own)
            if (gaps[there]?.pair === pair) ++there;
            else prunedOut!.push({ rank: pairs[pair]!.rank, statement: number, pair });
        prunedOut!.sort((a, b) => a.statement - b.statement || a.pair - b.pair);
      }
    }
    // An upper-only request for several pairs can omit the Jacobian of all
    // but its nearest one. A kept distance always needs the full derivative.
    // Beside a reach only pairs that are proven far are missing, and those are read anew.
    if (
      kept.length > 0 &&
      findings.length === before &&
      (reaches || gaps.length === allBounded.length) &&
      !allBounded.some((number) => pairs[number]!.selected) &&
      boundedEntries.every(({ own, asked }) => own.length === 1 || asked.least > -Infinity)
    )
      shared = gaps;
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
      for (const row of boundSolids(stmtGaps, gapOf, asked, slack, tolerance)) {
        if (
          kept.length > 0 &&
          !pairs[row.pair]!.selected &&
          row.asked.most < Infinity &&
          row.asked.least === -Infinity
        ) {
          const cap = boundedMost.get(pairKey(pairs[row.pair]!.pair));
          if (cap?.most === row.asked.most && cap.tolerance === tolerance) {
            if (cap.row !== undefined) (cap.earlier ??= []).push(cap.row);
            cap.row = found.length;
          }
        }
        add(row);
      }
    }
  }

  if (kept.length > 0) {
    const distanceTolerance = staging.staging.tolerance.distance;
    const near = slack +
      bodies.reduce((most, { reach }) => Math.max(most, reach), 0);
    // Joint and site reach alone omits solids offset from a turning link.
    // Keep the original neighbourhood and also every gap one step can close.
    let reading = near;
    const keptQuery: number[] = [];
    for (const index of kept) {
      const { pair } = pairs[index]!;
      const limit = pair.type === "inside"
        ? Infinity
        : Math.max(
            near,
            slack + AT_BOUND * distanceTolerance + stepOf(pair.a) + stepOf(pair.b),
          );
      if (prunedOut !== undefined && limit < Infinity) {
        const a = ballOf(pair.a);
        const b = ballOf(pair.b);
        if (a !== null && b !== null) {
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          const dz = a.z - b.z;
          const distance = Math.sqrt(dx * dx + dy * dy + dz * dz);
          const radii = a.r + b.r;
          const margin = FP_EPSILON * (1 + distance + radii);
          if (distance - radii - margin > pair.gap + limit) continue;
        }
      }
      // An exact interior clearance still has a signed distance. Its row
      // needs no change when even the full step leaves it slack.
      if (reaches && !boundedMost.has(pairKey(pair))) {
        const travel = stepOf(pair.a) + stepOf(pair.b);
        reaches.set(index, pair.gap + slack + AT_BOUND * distanceTolerance + travel);
      }
      keptQuery.push(index);
      reading = Math.max(reading, limit);
    }
    if (keptQuery.length > 0) {
      // An exact directed witness and its derivative belong to this pose.
      // A kept row may use them strictly inside its own near cutoff, even
      // when the two requests contain other pairs or have different orders.
      const close: readonly ISolidGap[] = keptGaps(
        keptQuery,
        shared,
        near,
        reading,
      );
      if (boundedMost.size === 0) {
        boundSolids(close, keptGap, null, 0, distanceTolerance).forEach(add);
      } else {
        for (let i: number = 0; i < close.length; ++i) {
          const one: ISolidGap = close[i]!;
          const own = pairs[one.pair]!.pair;
          const cap = boundedMost.get(pairKey(own));
          if (
            cap !== undefined &&
            cap.most < own.gap + slack &&
            cap.most + cap.tolerance > own.gap
          ) {
            // Keep the non-penetrating lower bound strictly above `own.gap` while staying inside
            // `MET * cap.tolerance` of `cap.most` so both the solid meeting and closing goal can be met together,
            // preserving the declared distance tolerance scale across all kept rows in the rank.
            const room: number = Math.min(
              slack,
              Math.max(0, cap.most - own.gap) + 0.5 * MET * cap.tolerance,
            );
            const least: number = own.gap + room;
            // A direct solve would aim at the bare surface, where rounding can
            // put the result just inside. Aim the joined equation at the same
            // interior point as the kept row. Score both original rows as usual.
            if (cap.row !== undefined && cap.most === own.gap) {
              cap.solidRank = Math.min(cap.solidRank ?? Infinity, pairs[one.pair]!.rank);
              cap.interior = least;
            }
            boundSolids([one], () => least, null, 0, distanceTolerance).forEach(
              add,
            );
          } else {
            boundSolids([one], keptGap, null, 0, distanceTolerance).forEach(
              add,
            );
          }
        }
      }
    }
  }
  // Direct projection uses one representative of a repeated cap. In a
  // ranked solve each earlier closing wish can pin the pair prematurely.
  // A stronger or equal solid already participates when the cap is solved:
  // changing that cap would change the balance of the original wishes.
  if (kept.length > 0) for (const cap of boundedMost.values()) {
    if (cap.row === undefined || cap.interior === undefined || cap.solidRank === undefined) continue;
    if (cap.earlier) for (const index of cap.earlier)
      aim(index, cap.interior, cap.solidRank, false);
    aim(cap.row, cap.interior, cap.solidRank, true);
  }
  return found;

  function aim(index: number, interior: number, solidRank: number, direct: boolean): void {
    const { rank, row } = found[index]!;
    if (!direct && rank >= solidRank) return;
    const upper = (interior - row.value) / row.tolerance;
    found[index] = {
      rank,
      row: {
        ...row,
        ...(direct && { directUpper: upper }),
        ...(rank < solidRank && { rankedUpper: upper }),
      },
    };
  }

  function keptGaps(
    query: readonly number[],
    boundedGaps: readonly ISolidGap[] | null,
    cutoff: number,
    reading: number,
  ): readonly ISolidGap[] {
    const original = keptClearance && ground.clearance?.original;
    const recent = keptClearance && !work && original && scene.clearance === ground.clearance &&
      scene.clearance?.reader === original.reader && scene.clearance.owner === original.owner &&
      !scene.selection && bounded.size === 0 && kept.length === pairs.length
      ? keptClearance : undefined;
    const fresh = (
      numbers: readonly number[],
      skipped?: readonly number[],
    ): readonly ISolidGap[] =>
      readSolids(
        scene,
        solids!,
        numbers,
        reading === Infinity ? null : reading,
        findings,
        skipped,
        readMoves,
        reaches ? beyond : undefined,
        recent,
      );
    if (boundedGaps === null || cutoff < 0) return fresh(query);
    // The bounded read had no cutoff. Only the kept gap limits reuse of
    // its exact distance, even when the two declarations differ.
    if (boundedGaps.length === query.length && boundedGaps.every((
      { pair, distance, exact, beyond: far },
      index,
    ) => {
      const a = pairs[pair]!.pair;
      const b = pairs[query[index]!]!.pair;
      return exact && !far && a.type === b.type && a.a === b.a && a.b === b.b &&
        distance < b.gap + cutoff;
    }))
      return boundedGaps.map((one, i) => ({ ...one, pair: query[i]! }));
    if (boundedGaps.length === 1 && query.length === 1) return fresh(query);
    // For a partial batch match the directed keys used by readSolids
    // so every scattered reading keeps its original validity and order.
    const key = (index: number): string => {
      const { type, a, b, gap } = pairs[index]!.pair;
      return `${type}:${a}:${b}:${Object.is(gap, -0) ? "-0" : gap}`;
    };
    const byPair: Map<string, ISolidGap> = new Map();
    for (const one of boundedGaps)
      if (one.exact && !one.beyond && one.distance < gapOf(one.pair) + cutoff)
        byPair.set(key(one.pair), one);
    if (byPair.size === 0) return fresh(query);
    const needed: number[] = [];
    const skipped: number[] = [];
    const matched: (ISolidGap | null)[] = query.map((index, position) => {
      const gap: ISolidGap | undefined = byPair.get(key(index));
      if (gap !== undefined) return { ...gap, pair: index };
      skipped.push(position - needed.length);
      needed.push(index);
      return null;
    });
    if (needed.length === query.length) return fresh(query);
    const measured: readonly ISolidGap[] = needed.length === 0
      ? []
      : fresh(needed, skipped);
    // A missing or proven-far pair has no reading. Do not advance over
    // the next returned row until its original declaration is reached.
    const out: ISolidGap[] = [];
    let cursor: number = 0;
    for (let i = 0; i < query.length; ++i) {
      const match: ISolidGap | null | undefined = matched[i];
      if (match) out.push(match);
      else if (measured[cursor]?.pair === query[i])
        out.push(measured[cursor++]!);
    }
    return out;
  }
}

const RADIAN: number = Math.PI / 180;

/** Conservative floating-point safety margin on sphere distance bounds. */
const FP_EPSILON: number = 1e-9;

/** World-placed bounding sphere of one solid link for conservative distance proofs. */
interface IWorldBall {
  readonly body: number;
  readonly local: number;
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly dcx: number;
  readonly dcy: number;
  readonly dcz: number;
  readonly r: number;
}

/** One row with the stated rank at which it counts. */
interface IRankedRow {
  readonly rank: number;
  readonly row: IPoseRow;
}
