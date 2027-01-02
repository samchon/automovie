import type { IAutoMovieResolvedPose } from "@automovie/interface";

import type { StagedFinding } from "../staged-answers/StagedFinding";
import { takeStaged } from "../staged-answers/takeStaged";
import type { IMeasuringScene } from "../statement-measuring/IMeasuringScene";
import type { StatementAsk } from "../statement-measuring/StatementAsk";
import { measureAsk } from "../statement-measuring/measureAsk";
import { sweepScene } from "../statement-measuring/sweepScene";
import type { IPoseEase } from "./IPoseEase";
import type { IPoseMiss } from "./IPoseMiss";
import type { IPoseProblem } from "./IPoseProblem";
import type { IPoseRow } from "./IPoseRow";
import type { IPoseState } from "./IPoseState";
import { MET } from "./MET";
import { RIG_SHARE } from "./RIG_SHARE";
import { SETTLED } from "./SETTLED";
import { bendRow } from "./bendRow";
import { departPose } from "./departPose";
import { easeWeights } from "./easeWeights";
import { massRows } from "./massRows";
import { measureLimb } from "./measureLimb";
import { pairRows } from "./pairRows";
import { poseRow } from "./poseRow";
import { reachRow } from "./reachRow";
import { readBox } from "./readBox";
import { rigRows } from "./rigRows";
import { rowError } from "./rowError";
import { weightOf } from "./weightOf";

/**
 * Read everything that the solve needs of one pose: all rows by their ranks, what each rank
 * misses, the departure with its cost, and the room of the unknowns.
 *
 * Rows of a rank stand in the order of their statements. What cannot be read on this pose has
 * no row, and why is told with the state.
 *
 * @param spared What an equation does not ask yet, in the unit of its value, by statement,
 *   and by the order of its rows. Absent, everything is asked.
 * @param prune Whether to skip exact narrowphase on bounded solid pairs proven slack and
 *   strictly non-nearest for one step (used during inner pose search; `answerPose` restores
 *   every pruned pair as `met` in original order).
 */
export function readState(
  problem: IPoseProblem,
  pose: IAutoMovieResolvedPose,
  spared?: ReadonlyMap<number, readonly number[]>,
  prune?: boolean,
): IPoseState;
/** A neighbouring pose supplies only the rows whose slopes pull on the saddle. */
export function readState(
  problem: IPoseProblem,
  pose: IAutoMovieResolvedPose,
  spared: undefined,
  prune: true | "nonPairSlopes",
): Pick<IPoseState, "rows">;
export function readState(
  problem: IPoseProblem,
  pose: IAutoMovieResolvedPose,
  spared?: ReadonlyMap<number, readonly number[]>,
  prune: boolean | "nonPairSlopes" = false,
): IPoseState {
  problem.work?.debit("attempts");
  const { props, ground, statements, ties, additions, freedoms, bodies, ranks, limbs, lengths, bends } = problem;
  const { staging, part, near, solids } = props;
  problem.work?.debit("operations");
  const scene: IMeasuringScene = sweepScene(ground, pose, part.unknowns);
  const findings: StagedFinding[] = [];
  const rows: IPoseRow[][] = ranks.map((): IPoseRow[] => []);
  // The same rank can receive many statements, pairs and masses. Keep
  // the first occurrence, just as a scan from the first row would.
  const byPhase: Map<number, IPoseRow[]>[] = [];
  ranks.forEach(({ phase, rank }, i) => {
    byPhase[phase] ??= new Map<number, IPoseRow[]>();
    const group = byPhase[phase];
    if (!group.has(rank)) group.set(rank, rows[i]!);
  });
  const rankOf = (phase: number, rank: number): IPoseRow[] => byPhase[phase]!.get(
    rank,
  )!;

  rankOf(0, 0).push(...rigRows(problem, scene, pose, findings));
  for (const number of ties)
    for (const ask of ground.asks.get(number)!) {
      problem.work?.debit("operations");
      for (const row of measureAsk(staging, scene, ask, number, findings)) {
        const { asked: { least, most }, tolerance } = row;
        // One that does not bind now asks for nothing.
        if (least > -Infinity || most < Infinity)
          rankOf(0, 1).push(poseRow(freedoms, { ...row, tolerance: RIG_SHARE * tolerance }, { statement: number, ask }));
      }
    }

  let asksDistance: boolean = false;
  for (const [number, target] of [
    ...statements.map((number: number) => [number, rankOf(1, staging.statements[number]!.rank!)] as const),
    ...additions.map((number: number) => [number, rankOf(2, 0)] as const),
  ]) {
    const later: readonly number[] = spared?.get(number) ?? [];
    let place: number = 0;
    for (const ask of ground.asks.get(number)!) {
      // Pairs of solids have ranks of their own and are read together.
      if (ask.type === "solids" && solids !== null) {
        asksDistance = true;
        continue;
      }
      problem.work?.debit("operations");
      const own: IPoseRow[] = ask.type === "place" && ask.kept === true
        ? rankOf(2, 1)
        : target;
      for (const row of measureAsk(staging, scene, ask, number, findings)) {
        own.push(poseRow(freedoms, row, { statement: number, ask, weight: weightOf(staging, number), spared: later[place++] }));
        if (problem.patches?.has(number) && (row.part === "turnX" || row.part === "turnZ") &&
          row.asked.most > 0 && row.asked.least === -row.asked.most && row.asked.most < Infinity)
          rankOf(2, 2).push(poseRow(freedoms, {
            ...row,
            asked: { least: 0, most: 0, leastRate: 0, mostRate: 0 },
          }, { statement: -1 }));
      }
    }
  }

  /** Where the bounds of the limbs stand among the rows of each rank. */
  const placed: readonly number[] = rows.map(({ length }) => length);

  const departure: Float64Array = departPose(problem, pose, near);
  const { posture } = problem;
  if (posture !== undefined)
    for (const [unknown, weight] of posture.weights) {
      const { kind, scale } = freedoms[unknown]!;
      const { angle, distance } = staging.staging.tolerance;
      const [unit, tolerance]: readonly ["deg" | "m", number] = kind === "slide"
        ? ["m", distance]
        : ["deg", angle];
      const change: Float64Array = new Float64Array(freedoms.length);
      change[unknown] = scale / tolerance;
      const value: number = departure[unknown]! * scale;
      const lack: number = -value / tolerance;
      rows[posture.rank]!.push({
        statement: -1,
        pair: -1,
        part: `posture ${unknown}`,
        limit: null,
        value,
        unit,
        tolerance,
        weight,
        lower: lack,
        upper: lack,
        change,
        along: null,
        rate: 0,
        drift: null,
      });
    }

  const pruned: IPoseState.IPrunedPair[] | undefined = prune ? [] : undefined;
  // Pair numbers distinguish the keys of these rows from every requested slope.
  // With limbs, another miss must already require the same reach measurements below.
  const skipMargins: boolean = prune === "nonPairSlopes" && problem.work === undefined &&
    solids !== null && !asksDistance && sharedMargins(problem, scene) &&
    (limbs.size === 0 || rows.some((own) => own.some((row) => Math.abs(rowError(row)) > SETTLED)));
  if (!skipMargins)
    for (const { rank, row } of pairRows(problem, scene, findings, pruned))
      rankOf(1, rank).push(row);
  for (const { rank, row } of massRows(problem, scene, findings))
    (rank === null ? rankOf(4, 0) : rankOf(1, rank)).push(row);
  for (const bend of bends) {
    const row: IPoseRow | null = takeStaged(
      bendRow(problem, scene, bend),
      findings,
    );
    if (row !== null) rankOf(3, 0).push(row);
  }

  const misses: readonly IPoseMiss[] = rows.map(
    (all: readonly IPoseRow[]): IPoseMiss => {
      let most: number = 0;
      let sum: number = 0;
      let fixed: number = 0;
      for (const row of all) {
        const error: number = rowError(row);
        const size: number = Math.abs(error);
        if (size > most) most = size;
        const term: number = row.weight * error * error;
        sum += term;
        if (term > 0 && row.change.every((slope: number): boolean => slope === 0))
          fixed += term;
      }
      if (most <= MET) return { most, sum: 0 };
      return fixed > 0 ? { most, sum, fixed } : { most, sum };
    },
  );
  const poseByBody: Map<number, IAutoMovieResolvedPose.IBody> = new Map(
    pose.bodies.map((one) => [one.body, one]),
  );
  const release = freedoms.length ? problem.work?.reserve(freedoms.length * Float64Array.BYTES_PER_ELEMENT) : undefined;
  let ease: IPoseEase;
  try {
    const values: Float64Array = new Float64Array(freedoms.length);
    for (let i: number = 0; i < freedoms.length; ++i) {
      const { body, coordinate } = freedoms[i]!;
      if (coordinate >= 0) {
        problem.work?.debit("traversed", 2 * Float64Array.BYTES_PER_ELEMENT);
        values[i] = poseByBody.get(bodies[body]!.body)!.values[coordinate]!;
      }
    }
    ease = easeWeights(freedoms, values, departure);
  } finally {
    release?.();
  }
  // A pose that serves every wish at its least cost asks for no step, so no length bounds one.
  if (
    limbs.size > 0 &&
    (misses.some(({ most }) => most > SETTLED) ||
    ease.offsets.some((
    offset,
  ) => offset !== 0))
  )
    rows.forEach((own, rank): void => {
      const read: Map<StatementAsk, IPoseRow[]> = new Map();
      for (const row of own.slice(0, placed[rank]!))
        if (row.ask !== undefined && limbs.has(row.ask)) {
          const some: IPoseRow[] | undefined = read.get(row.ask);
          if (some === undefined) read.set(row.ask, [row]);
          else some.push(row);
        }
      const reaches: readonly IPoseRow[] = [...read].flatMap((
        [ask, some],
      ): readonly IPoseRow[] => {
        if (!lengths.has(ask))
          lengths.set(ask, measureLimb(problem, scene, limbs.get(ask)!, problem.findings));
        const limb: IPoseProblem.ILimb | null = lengths.get(ask)!;
        const row: IPoseRow | null = limb && reachRow(problem, scene, ask, limb, some);
        return row === null ? [] : [row];
      });
      own.splice(placed[rank]!, 0, ...reaches);
    });
  return {
    pose,
    scene,
    rows,
    misses,
    departure,
    ease,
    box: readBox(problem, pose),
    findings,
    ...(pruned !== undefined && pruned.length > 0 ? { pruned } : {}),
  };
}

/** Only the built-in reader on complete, swept links can be left uncalled. */
function sharedMargins({ ground, props }: IPoseProblem, scene: IMeasuringScene): boolean {
  const { clearance } = ground;
  const original = clearance?.original;
  if (!clearance || !original || scene.selection || clearance.solids !== props.solids ||
    clearance.reader !== original.reader || clearance.owner !== original.owner || !original.owner)
    return false;
  const { first, bodies, pairs } = clearance.solids;
  if (original.solids.first !== first || original.solids.bodies !== bodies || original.solids.pairs !== pairs)
    return false;
  const owner = original.owner;
  for (const body of owner.placed) {
    const swept = scene.placing.links[body];
    if (!swept || first[body]! < 0 || first[body]! * 7 + swept.frames.length > bodies.links.length * 7) return false;
  }
  const present = (solid: number): boolean => {
    const link = bodies.links[solid];
    const cores = bodies.cores[solid];
    if (!link?.solids.length || bodies.faults[solid] !== null || cores?.length !== link.solids.length ||
      cores.some((core) => core === null)) return false;
    const body = owner(solid);
    const frames = scene.placing.links[body]?.frames;
    if (!frames) return false;
    const offset: number = 7 * (solid - first[body]!);
    if (offset < 0 || offset + 7 > frames.length) return false;
    // Composing a descendant translation can overflow even with a bounded root.
    for (let i: number = 0; i < 7; ++i) {
      if (Math.abs(frames[offset + i]!) < Infinity) continue;
      return false;
    }
    const ball: number = 4 * solid;
    const extent: number = Math.abs(bodies.balls[ball]!) + Math.abs(bodies.balls[ball + 1]!) +
      Math.abs(bodies.balls[ball + 2]!) + bodies.balls[ball + 3]!;
    return extent + Math.max(Math.abs(frames[offset]!), Math.abs(frames[offset + 1]!),
      Math.abs(frames[offset + 2]!)) < Infinity;
  };
  return pairs.every(({ statement, selected, pair }) =>
    statement === null && !selected && pair.type === "apart" && present(pair.a) && present(pair.b));
}
