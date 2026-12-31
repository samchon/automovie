import type { IAutoMovieQuantity } from "@automovie/interface";

import type { AutoMovieKinematicsPoseSolve } from "../../services/AutoMovieKinematicsPoseSolve";
import { lengthOf } from "../least-work/lengthOf";
import { takeStaged } from "../staged-answers/takeStaged";
import type { IPoseProblem } from "./IPoseProblem";
import type { IRateRow } from "./IRateRow";
import { rankRates } from "./rankRates";
import { readOpponents } from "./readOpponents";

/**
 * Tell for each wanted speed what the rates of a finished pose lack of it.
 *
 * The three directions of a velocity are one wish, and what they lack is a length. A miss is
 * asked once more alone, while the pose, all stronger wishes and the others of its own rank
 * keep what they have, and what presses then is what held it back.
 */
export function answerSpeeds(
  { speeds, findings, work }: IPoseProblem,
  asked: readonly (readonly IRateRow[])[],
  weights: Float64Array,
  rates: Float64Array,
): readonly AutoMovieKinematicsPoseSolve.IAnswer[] {
  // Index wished speed rows by speed in a single pass and memoize row dot products so shared
  // stronger rows are evaluated once across multiple missed speeds.
  const speedRank: Map<IPoseProblem.ISpeed, number> = new Map();
  const speedRows: Map<IPoseProblem.ISpeed, IRateRow[]> = new Map();
  for (let r: number = 0; r < asked.length; ++r) {
    const rows: readonly IRateRow[] = asked[r]!;
    for (let i: number = 0; i < rows.length; ++i) {
      const row: IRateRow = rows[i]!;
      const speed: IPoseProblem.ISpeed | null = row.speed;
      if (speed === null || !speed.wished) continue;
      if (!speedRank.has(speed)) speedRank.set(speed, r);
      let list: IRateRow[] | undefined = speedRows.get(speed);
      if (list === undefined) {
        list = [];
        speedRows.set(speed, list);
      }
      list.push(row);
    }
  }

  const keptCache: Map<IRateRow, IRateRow> = new Map();
  const valueCache: Map<IRateRow, { readonly change: Float64Array; readonly value: number }> = new Map();
  const evalRow = (row: IRateRow): { readonly change: Float64Array; readonly value: number } => {
    let cached = valueCache.get(row);
    if (cached !== undefined) return cached;
    const change: Float64Array = row.change;
    let sum: number = 0;
    for (let u: number = 0; u < change.length; ++u) sum += change[u]! * rates[u]!;
    cached = { change, value: sum };
    valueCache.set(row, cached);
    return cached;
  };
  const valueOf = (row: IRateRow): number => evalRow(row).value;
  const keep = (row: IRateRow): IRateRow => {
    let kept: IRateRow | undefined = keptCache.get(row);
    if (kept !== undefined) return kept;
    const { change, value } = evalRow(row);
    kept = {
      change,
      ...(row.turn === undefined ? {} : { turn: row.turn }),
      ...(row.pinned === undefined ? {} : { pinned: row.pinned }),
      least: Math.min(row.least, value),
      most: Math.max(row.most, value),
      weight: row.weight,
      sharpness: row.sharpness,
      statement: row.statement,
      behind: row.behind,
      speed: row.speed,
    };
    keptCache.set(row, kept);
    return kept;
  };

  const answers: AutoMovieKinematicsPoseSolve.IAnswer[] = [];
  for (const speed of speeds) {
    if (!speed.wished) continue;
    const rank: number | undefined = speedRank.get(speed);
    if (rank === undefined) continue;
    const wish: readonly IRateRow[] = speedRows.get(speed)!;
    const lacks: number = lengthOf(
      wish.map((row: IRateRow): number => {
        const value: number = valueOf(row);
        return Math.max(row.least - value, value - row.most, 0);
      }),
    );
    const remains: IAutoMovieQuantity = {
      value: lacks * speed.tolerance,
      unit: speed.unit,
    };
    const { statement, part } = speed;
    if (lacks <= 1) {
      answers.push({
        statement,
        pair: -1,
        part,
        outcome: { type: "met", remains, by: "samples" },
      });
      continue;
    }
    const stronger: (readonly IRateRow[])[] = new Array(rank + 1);
    for (let r: number = 0; r < rank; ++r) {
      stronger[r] = asked[r]!.map(keep);
    }
    const peerRows: IRateRow[] = [];
    const ownRank: readonly IRateRow[] = asked[rank]!;
    for (let i: number = 0; i < ownRank.length; ++i) {
      const row: IRateRow = ownRank[i]!;
      if (row.speed !== speed) peerRows.push(keep(row));
    }
    stronger[rank] = peerRows;
    const program = takeStaged(
      rankRates([...stronger, wish], weights, rates, null, work),
      findings,
    );
    answers.push({
      statement,
      pair: -1,
      part,
      outcome: {
        type: "nearest",
        remains,
        against: program === null
          ? []
          : readOpponents(stronger, program, weights),
      },
    });
  }
  return answers;
}
