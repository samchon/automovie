import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { AutoMovieKinematicsRankedProgram } from "../../services/AutoMovieKinematicsRankedProgram";
import type { IStructuredRank } from "../ranked-program/IStructuredRank";
import { checkStructuredRanks } from "../ranked-program/checkStructuredRanks";
import { solveStructuredRanks } from "../ranked-program/solveStructuredRanks";
import type { IPoseBox } from "./IPoseBox";
import type { IPoseMiss } from "./IPoseMiss";
import type { IPoseProblem } from "./IPoseProblem";
import type { IPoseRow } from "./IPoseRow";
import type { IPoseState } from "./IPoseState";
import { MET } from "./MET";
import { curveRows } from "./curveRows";
import { linesToward } from "./linesToward";
import { pullsOfMiss } from "./pullsOfMiss";
import { rowError } from "./rowError";
import { withPoseScratch } from "./withPoseScratch";

/**
 * Ask the ranked program for one step from a pose.
 *
 * The first rank is the room around the pose, passed as implicit diagonal bounds plus sparse
 * linear limits (avoiding O(D^2) diagonal materialization). The last rank is the cost of the
 * answer rather than the shortness of the step, so unknowns are counted from where that cost
 * is least. A rank with a wish that no pose can meet also has the curve of what that wish misses.
 *
 * @param radius Greatest change, as a part of the longest step of each unknown.
 * @param keep Tells the rows that only keep what the pose has. Then the shortest step is
 *   taken, which brings the other rows back.
 */
export function stepRanks(
  problem: IPoseProblem,
  state: IPoseState,
  radius: number,
  keep: ((row: IPoseRow, rank: number) => boolean) | null,
): IAutoMovieStagingResult<IRankedStep> {
  if (keep === null)
    return requestStep(problem, state, radius, keep, state.ease.weights, state.ease.offsets);
  return withPoseScratch(problem.work, (allocate) => {
    const weights = allocate(problem.freedoms.length);
    for (let i = 0; i < weights.length; ++i) weights[i] = problem.freedoms[i]!.cost;
    return requestStep(problem, state, radius, keep, weights, allocate(weights.length));
  });
}

function requestStep(
  problem: IPoseProblem,
  state: IPoseState,
  radius: number,
  keep: ((row: IPoseRow, rank: number) => boolean) | null,
  weights: Float64Array,
  offsets: Float64Array,
): IAutoMovieStagingResult<IRankedStep> {
  const { freedoms, ranks, beyond } = problem;
  const { rows, box } = state;
  const size: number = freedoms.length;
  let curves: readonly (readonly Float64Array[])[] = rows.map((own) =>
    beyond === undefined
      ? []
      : curveRows(
          problem,
          state,
          own.flatMap((row) => (beyond.has(row.statement)
            ? [[row, row.weight * rowError(row)] as const]
            : [])),
        ),
  );
  const hasOffsets: boolean = keep === null;
  const about = (row: Float64Array): number => {
    if (!hasOffsets) return 0;
    let sum: number = 0;
    for (let unknown: number = 0; unknown < size; ++unknown) {
      const val: number = row[unknown]!;
      if (val !== 0) sum += val * offsets[unknown]!;
    }
    return sum;
  };

  /** Build the implicit-diagonal room rank for one sense without allocating a D x D matrix. */
  const buildRoom = (
    lines: readonly IPoseBox.ILine[],
    allocate: (size: number) => Float64Array,
  ): IStructuredRank => {
    const count: number = size + lines.length;
    const lower: Float64Array = allocate(count).fill(-Infinity);
    const upper: Float64Array = allocate(count);
    for (let unknown: number = 0; unknown < size; ++unknown) {
      const way: number = radius * freedoms[unknown]!.step;
      const off: number = offsets[unknown]!;
      lower[unknown] = Math.max(box.least[unknown]!, -way) + off;
      upper[unknown] = Math.min(box.most[unknown]!, way) + off;
    }
    const sparseLines: (readonly (readonly [number, number])[])[] = new Array(
      lines.length,
    );
    for (let index: number = 0; index < lines.length; ++index) {
      const { terms, room } = lines[index]!;
      sparseLines[index] = terms;
      let bound: number = room;
      if (hasOffsets) {
        for (let t: number = 0; t < terms.length; ++t) {
          const [unknown, share] = terms[t]!;
          bound += share * offsets[unknown]!;
        }
      }
      upper[size + index] = bound;
    }
    return { kind: "room", lower, upper, lines: sparseLines };
  };

  /** With a direction every slope and side is taken that holds along it. */
  let slopes: Map<IPoseRow, Float64Array> | undefined;
  let sides: readonly (Int8Array | undefined)[] | undefined;
  const ask = (
    sense: Float64Array | null,
  ): IAutoMovieStagingResult<AutoMovieKinematicsRankedProgram.IStep> =>
    withPoseScratch(problem.work, (allocate) => measure(sense, allocate));
  const measure = (
    sense: Float64Array | null,
    allocate: (size: number) => Float64Array,
  ): IAutoMovieStagingResult<AutoMovieKinematicsRankedProgram.IStep> => {
    problem.work?.debit("operations");
    let contacts: { rank: number; index: number; change: Float64Array; bound: number }[] | undefined;
    const structuredRanks: IStructuredRank[] = [
      buildRoom(linesToward(box, sense), allocate),
      ...rows.map((own: readonly IPoseRow[], rank: number): IStructuredRank => {
        const curve: readonly Float64Array[] = curves[rank]!;
        const count: number = own.length + curve.length;
        const changes: Float64Array[] = new Array<Float64Array>(count);
        const lower: Float64Array = allocate(count);
        const upper: Float64Array = allocate(count);
        const rowWeights: Float64Array = allocate(count);
        for (const [index, change] of curve.entries()) {
          const place: number = own.length + index;
          changes[place] = change;
          lower[place] = about(change);
          upper[place] = lower[place]!;
          rowWeights[place] = 1;
        }
        for (let index: number = 0; index < own.length; ++index) {
          const row: IPoseRow = own[index]!;
          const kept: boolean = keep !== null && keep(row, rank);
          const change: Float64Array =
            (sense === null ? undefined : slopes?.get(row)) ?? row.change;
          changes[index] = change;
          const shift: number = about(change);
          lower[index] = (kept ? Math.min(row.lower, 0) : row.lower) + shift;
          // Aim an approaching pair at the same interior point as a direct
          // step. Otherwise the stronger closing row can pin it to the bare
          // surface before the solid row gets to keep its margin.
          if (!kept && row.rankedUpper !== undefined && row.lower === -Infinity && row.upper < 0) {
            upper[index] = row.rankedUpper + shift;
            (contacts ??= []).push({ rank, index, change, bound: row.upper });
          } else upper[index] = (kept ? Math.max(row.upper, 0) : row.upper) + shift;
          rowWeights[index] = row.weight;
        }
        return {
          kind: "rows",
          rows: changes,
          ...(sides?.[rank] === undefined ? {} : { sides: sides[rank] }),
          lower,
          upper,
          weights: rowWeights,
          // Coupled free turns can lose leverage after their pins are met.
          // The mean inverse angular cost is meaningful only in a component
          // with no linear coordinates. Restoration keeps the original ranks.
          ...(keep === null && ranks[rank]!.phase === 3 && count > 1
            ? {
                damp: (
                  columns: readonly number[] | Int32Array,
                  length: number,
                ): boolean =>
                  length > 1 && columns.every((column: number): boolean => {
                    const { kind } = freedoms[column]!;
                    return kind === "turn" || kind === "spin";
                  }),
              }
            : {}),
        };
      }),
    ];
    const invalid = checkStructuredRanks({
      size,
      ranks: structuredRanks,
      weights,
    });
    if (invalid !== null) return invalid;
    const value = solveStructuredRanks({
      work: problem.work,
      size,
      weights,
      rounds: Math.max(200, 10 * (size + rows.flat().length + curves.flat().length)),
      // Relative to the unknowns, for one Gauss-Newton linearization step. The outer pose loop goes on from there.
      tolerance: 1e-4,
      // The solver may take a tenth of what a row may miss and still count as met.
      miss: MET / 10,
      pressures: false,
      ranks: structuredRanks,
    });
    // Only the direction uses the interior target. Even the predicted
    // miss is against the original one-sided wish, as is the pose score.
    if (contacts !== undefined)
      for (const { rank, index, change, bound } of contacts) {
        // Subtract the ease offsets before projecting, just as stepOf
        // does. Adding the shift to a small bound can round it away.
        const at = change.reduce((sum, x, i) => sum + x * (value.step[i]! - offsets[i]!), 0);
        value.missed[rank + 1]![index] = Math.max(0, at - bound);
      }
    return { success: true, value };
  };

  let answer: IAutoMovieStagingResult<AutoMovieKinematicsRankedProgram.IStep> =
    ask(null);
  if (!answer.success) return answer;
  const stepOf = (
    { step }: AutoMovieKinematicsRankedProgram.IStep,
  ): Float64Array =>
    step.map(
      (value: number, unknown: number): number => value - offsets[unknown]!,
    );
  const sense: Float64Array = stepOf(answer.value);
  // Only re-solve when the chosen step violates an active dent side or activates a directional slope.
  const dentViolated: boolean = box.dents.some(
    ({ sides: [lower, higher], across }) => {
      const grows: boolean =
        across.reduce(
          (sum: number, [unknown, factor]) => sum + factor * sense[unknown]!,
          0,
        ) > 0;
      const kept = box.lines[grows ? higher : lower]!;
      const value: number = kept.terms.reduce(
        (sum: number, [unknown, factor]) => sum + factor * sense[unknown]!,
        0,
      );
      // Dimensionless 1e-9 slack on normalized box-dent inequality guards floating-point rounding of `kept.room`.
      return value > kept.room + 1e-9;
    },
  );
  for (const own of rows)
    for (const row of own) {
      if (row.along === null) continue;
      const change = row.along(sense);
      if (change !== null) (slopes ??= new Map()).set(row, change);
    }
  const turns: boolean = dentViolated || slopes !== undefined;
  if (turns) {
    // Dents can reorder the hard room. Only the wish rows keep their
    // identities. Select the side in the original linearization.
    const first = answer.value;
    if (first.stopped === "settled")
      sides = rows.map((own, rank) => {
        let edges: Int8Array | undefined;
        for (const i of first.active[rank + 1]!) {
          const row = own[i];
          if (row === undefined || row.lower === row.upper) continue;
          const kept: boolean = keep !== null && keep(row, rank);
          const low = kept ? Math.min(row.lower, 0) : row.lower;
          const high = kept ? Math.max(row.upper, 0) : row.upper;
          if (low === -Infinity && high === Infinity) continue;
          const at = row.change.reduce((sum, x, j) => sum + x * sense[j]!, 0);
          (edges ??= new Int8Array(own.length))[i] = at - low <= high - at ? -1 : 1;
        }
        return edges;
      });
    answer = ask(sense);
    if (!answer.success) return answer;
  }
  // What a rank goes on missing pulls against the stronger rows. Only with the curve of these pulls does the step end where they balance.
  if (beyond === undefined) {
    const { missed, active } = answer.value;
    const step: Float64Array = stepOf(answer.value);
    const misses = rows.map((_, rank) =>
      ranks[rank]!.phase <= 2 && missed[rank + 1]!.some((miss) => Math.abs(miss) > MET));
    const last: number = misses.lastIndexOf(true);
    // An angle bends across its way and never along it. A stronger angle that the step is still to close
    // counts its own curve, or a weaker wish would lead the step aside, where the angle opens again.
    curves = rows.map((own, rank) => {
      if (rank > last) return [];
      return curveRows(problem, state, misses[rank]
        ? pullsOfMiss(problem, state, { step, missed, active }, rank)
        : own.flatMap((row) => (row.ask?.type === "measure" && row.ask.reader.type === "angle"
            ? [[row, row.weight * rowError(row)] as const]
            : [])));
    });
    if (curves.some(({ length }) => length > 0)) {
      answer = ask(turns ? sense : null);
      if (!answer.success) return answer;
    }
  }
  const program: AutoMovieKinematicsRankedProgram.IStep = answer.value;
  return {
    success: true,
    value: {
      step: stepOf(program),
      missed: program.missed,
      promised: ranks.map((_: IPoseProblem.IRank, rank: number): IPoseMiss => {
        // A curve is no wish, so what is left of it is none.
        const own: readonly IPoseRow[] = rows[rank]!;
        const missed: Float64Array = program.missed[rank + 1]!.subarray(0, own.length);
        let most: number = 0;
        let sum: number = 0;
        let fixed: number = 0;
        for (let index: number = 0; index < own.length; ++index) {
          const miss: number = missed[index]!;
          const size: number = Math.abs(miss);
          if (size > most) most = size;
          const row: IPoseRow = own[index]!;
          const term: number = row.weight * miss * miss;
          sum += term;
          if (term > 0 && row.change.every((slope: number): boolean => slope === 0))
            fixed += term;
        }
        if (most <= MET) return { most, sum: 0 };
        return fixed > 0 ? { most, sum, fixed } : { most, sum };
      }),
    },
  };
}

/** One asked step. */
interface IRankedStep {
  /** The step, radians and metres. */
  readonly step: Float64Array;

  /** Predicted row errors, with the room first and any curvature rows last in their rank. */
  readonly missed: AutoMovieKinematicsRankedProgram.IStep["missed"];

  /** What each rank would miss by the slopes of this pose. */
  readonly promised: readonly IPoseMiss[];
}
