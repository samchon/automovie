import type { IAutoMovieResolvedPose, IAutoMovieStagingResult } from "@automovie/interface";

import type { IMeasuringScene } from "../statement-measuring/IMeasuringScene";
import { measureAsk } from "../statement-measuring/measureAsk";
import { sweepScene } from "../statement-measuring/sweepScene";
import type { IPoseMiss } from "./IPoseMiss";
import type { IPoseProblem } from "./IPoseProblem";
import type { IPoseRow } from "./IPoseRow";
import type { IPoseState } from "./IPoseState";
import { bendRow } from "./bendRow";
import { departPose } from "./departPose";
import { easeWeights } from "./easeWeights";
import { massRows } from "./massRows";
import { pairRows } from "./pairRows";
import { poseRow } from "./poseRow";
import { readBox } from "./readBox";
import { rigRows } from "./rigRows";
import { rowError } from "./rowError";
import { weightOf } from "./weightOf";

/** Tolerances within which a whole rank counts as met. More accuracy is no gain. */
const MET: number = 0.1;

/**
 * Read everything that the solve needs of one pose: all rows by their ranks, what each rank
 * misses, the departure with its cost, and the room of the unknowns.
 *
 * Rows of a rank stand in the order of their statements.
 *
 * @param spared What an equation does not ask yet, in the unit of its value, by statement,
 *   and by the order of its rows. Absent, everything is asked.
 */
export function readState(problem: IPoseProblem, pose: IAutoMovieResolvedPose, spared?: ReadonlyMap<number, readonly number[]>): IAutoMovieStagingResult<IPoseState> {
  const { props, ground, statements, additions, freedoms, bodies, ranks, bends } = problem;
  const { staging, part, near, solids } = props;
  const swept: IAutoMovieStagingResult<IMeasuringScene> = sweepScene(ground, pose, part.unknowns);
  if (!swept.success) return swept;
  const scene: IMeasuringScene = swept.value;
  const rows: IPoseRow[][] = ranks.map((): IPoseRow[] => []);
  const rankOf = (phase: number, rank: number): IPoseRow[] => rows[ranks.findIndex((one) => one.phase === phase && one.rank === rank)]!;

  const kept: IAutoMovieStagingResult<readonly IPoseRow[]> = rigRows(problem, scene, pose);
  if (!kept.success) return kept;
  rankOf(0, 0).push(...kept.value);

  for (const [number, target] of [
    ...statements.map((number: number) => [number, rankOf(1, staging.statements[number]!.rank!)] as const),
    ...additions.map((number: number) => [number, rankOf(2, 0)] as const),
  ]) {
    const later: readonly number[] = spared?.get(number) ?? [];
    let place: number = 0;
    for (const ask of ground.asks.get(number)!) {
      // Pairs of solids have ranks of their own and are read together.
      if (ask.type === "solids" && solids !== null) continue;
      const measured = measureAsk(staging, scene, ask, number);
      if (!measured.success) return measured;
      for (const row of measured.value) target.push(poseRow(freedoms, row, { statement: number, weight: weightOf(staging, number), spared: later[place++] }));
    }
  }

  const pairs = pairRows(problem, scene);
  if (!pairs.success) return pairs;
  for (const { rank, row } of pairs.value) rankOf(1, rank).push(row);
  const masses = massRows(problem, scene);
  if (!masses.success) return masses;
  for (const { rank, row } of masses.value) (rank === null ? rankOf(4, 0) : rankOf(1, rank)).push(row);
  for (const bend of bends) {
    const row: IAutoMovieStagingResult<IPoseRow | null> = bendRow(problem, scene, bend);
    if (!row.success) return row;
    if (row.value !== null) rankOf(3, 0).push(row.value);
  }

  const misses: readonly IPoseMiss[] = rows.map((own: readonly IPoseRow[]): IPoseMiss => {
    const most: number = own.reduce((greatest: number, row: IPoseRow): number => Math.max(greatest, Math.abs(rowError(row))), 0);
    const sum: number = own.reduce((all: number, row: IPoseRow): number => {
      const error: number = rowError(row);
      return all + row.weight * error * error;
    }, 0);
    return { most, sum: most <= MET ? 0 : sum };
  });
  const departure: Float64Array = departPose(problem, pose, near);
  const values: Float64Array = Float64Array.from(freedoms, ({ body, coordinate }): number =>
    coordinate < 0 ? 0 : pose.bodies.find((one) => one.body === bodies[body]!.body)!.values[coordinate]!);
  return { success: true, value: { pose, rows, misses, departure, ease: easeWeights(freedoms, values, departure), box: readBox(problem, pose) } };
}
