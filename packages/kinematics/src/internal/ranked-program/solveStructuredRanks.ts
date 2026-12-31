import type { AutoMovieKinematicsRankedProgram } from "../../services/AutoMovieKinematicsRankedProgram";
import type { IRankedState } from "./IRankedState";
import type { IStructuredRank } from "./IStructuredRank";
import { RANKED_LIMITS } from "./RANKED_LIMITS";
import { enterRow } from "./enterRow";
import { leastDistance } from "./leastDistance";
import { loadStructuredRanks } from "./loadStructuredRanks";
import { measurePressures } from "./measurePressures";
import { partitionRankComponents } from "./partitionRankComponents";
import { serveByLength } from "./serveByLength";
import { serveRank } from "./serveRank";
import { settleRows } from "./settleRows";

/**
 * Serve structured ranks one after the other, and within a rank the far longer rows before the
 * short ones.
 */
export function solveStructuredRanks(
  props: IStructuredProps,
): AutoMovieKinematicsRankedProgram.IStep {
  // A common multiplier of all costs does not change the minimizing
  // step. Remove extreme cost units before multiplying by row entries.
  let light = Infinity;
  let heavy = 0;
  for (const cost of props.weights) {
    light = Math.min(light, cost);
    heavy = Math.max(heavy, cost);
  }
  if (heavy > 0 && (light < 1e-100 || light > 1e100)) {
    const scale = Math.max(light, heavy / (Number.MAX_VALUE / 2));
    return serveByLength(
      {
        ...props,
        weights: props.weights.map((cost) => cost / scale),
        unit: scale,
      },
      solveComponents,
    );
  }
  return serveByLength(props, solveComponents);
}

/**
 * Serve structured ranks one after the other, splitting genuinely independent row/column
 * connected components without reordering floating-point sums and keeping untouched diagonal
 * rows implicit.
 *
 * Components advance rank-by-rank together so global rank scales, rank-0 infeasibility fallback,
 * first-missed-rank pressure attribution (`open`), shared iteration budgets, and prefix rollback
 * on budget exhaustion match the unsplit solver exactly.
 *
 * @reference [DAQP](https://github.com/darnstrom/daqp): hierarchical quadratic programming driver.
 */
function solveComponents(
  props: IStructuredProps,
): AutoMovieKinematicsRankedProgram.IStep {
  const { size, ranks, weights, rounds, tolerance, miss, pressures = true } = props;
  const rankCount: number = ranks.length;
  const ends: Int32Array = new Int32Array(rankCount + 1);
  for (let r: number = 0; r < rankCount; ++r)
    ends[r + 1] = ends[r]! + ranks[r]!.lower.length;
  const totalRowCount: number = ends[rankCount]!;

  if (size === 0) return finalizeEmpty(ranks, ends);
  if (totalRowCount === 0) {
    const emptyInt: Int32Array[] = new Array<Int32Array>(rankCount);
    const emptyFloat: Float64Array[] = new Array<Float64Array>(rankCount);
    for (let r: number = 0; r < rankCount; ++r) {
      emptyInt[r] = new Int32Array(0);
      emptyFloat[r] = new Float64Array(0);
    }
    return {
      step: new Float64Array(size),
      missed: emptyFloat,
      active: emptyInt,
      pressures: pressures ? emptyFloat.map(() => new Float64Array(0)) : [],
      rounds: 0,
      stopped: "settled",
    };
  }

  const invSqrtWeights: Float64Array = new Float64Array(size);
  for (let c: number = 0; c < size; ++c)
    invSqrtWeights[c] = 1 / Math.sqrt(weights[c]!);

  const {
    single,
    components: compColsList,
    colToComp,
    colToLocal,
    origFirst,
    origLast,
    rankScales,
  } = partitionRankComponents(size, ranks, invSqrtWeights, ends);

  // A damped preference needs each component's residual even in small systems.
  if (
    single ||
    (size <= 8 &&
    ranks[0]?.kind === "room" &&
    !ranks.some((rank) => rank.kind === "rows" && rank.damp))
  )
    return solveSingleComponent(props, ends, invSqrtWeights, origFirst, origLast, compColsList[0]!);

  const compCount: number = compColsList.length;

  // Assign every non-zero row to its unique component, preserving ascending row order per rank.
  const compRankRows: number[][][] = Array.from({ length: compCount }, () =>
    Array.from({ length: rankCount }, () => []),
  );
  const zeroRankRows: number[][] = Array.from({ length: rankCount }, () => []);
  for (let rank: number = 0; rank < rankCount; ++rank) {
    const start: number = ends[rank]!;
    const rowCount: number = ranks[rank]!.lower.length;
    for (let row: number = 0; row < rowCount; ++row) {
      const firstNz: number = origFirst[start + row]!;
      if (firstNz >= size) zeroRankRows[rank]!.push(row);
      else compRankRows[colToComp[firstNz]!]![rank]!.push(row);
    }
  }

  // Detect trivial singleton components (single unknown, only rank-0 diagonal box bound holding 0).
  const activeComps: IActiveComponent[] = [];
  for (let compId: number = 0; compId < compCount; ++compId) {
    const cols: readonly number[] = compColsList[compId]!;
    const byRank: number[][] = compRankRows[compId]!;
    let totalCompRows: number = 0;
    for (let r: number = 0; r < rankCount; ++r)
      totalCompRows += byRank[r]!.length;
    if (totalCompRows === 0) continue;
    if (cols.length === 1 && totalCompRows === 1 && byRank[0]!.length === 1) {
      const r0: number = byRank[0]![0]!;
      const spec0: IStructuredRank = ranks[0]!;
      const lo: number = spec0.lower[r0]!;
      const hi: number = spec0.upper[r0]!;
      if (lo <= 0 && hi >= 0) continue;
    }

    const cSize: number = cols.length;
    const cWeights: Float64Array = new Float64Array(cSize);
    for (let i: number = 0; i < cSize; ++i) cWeights[i] = weights[cols[i]!]!;

    const cRanks: IStructuredRank[] = [];
    const cGlobalRows: Int32Array[] = [];
    for (let rank: number = 0; rank < rankCount; ++rank) {
      const localRows: number[] = byRank[rank]!;
      const m: number = localRows.length;
      const spec: IStructuredRank = ranks[rank]!;
      const gStart: number = ends[rank]!;
      const gRows: Int32Array = new Int32Array(m);
      const cLower: Float64Array = new Float64Array(m);
      const cUpper: Float64Array = new Float64Array(m);
      const cRowWeights: Float64Array | null =
        spec.kind !== "room" && spec.weights !== null
          ? new Float64Array(m)
          : null;
      const cMatrix: Float64Array[] = new Array<Float64Array>(m);

      for (let i: number = 0; i < m; ++i) {
        const origRow: number = localRows[i]!;
        gRows[i] = gStart + origRow;
        cLower[i] = spec.lower[origRow]!;
        cUpper[i] = spec.upper[origRow]!;
        if (
          cRowWeights !== null &&
          spec.kind !== "room" &&
          spec.weights !== null
        )
          cRowWeights[i] = spec.weights[origRow]!;
        const subRow: Float64Array = new Float64Array(cSize);
        if (spec.kind === "room") {
          if (origRow < size) {
            subRow[colToLocal[origRow]!] = 1;
          } else {
            const terms = spec.lines[origRow - size]!;
            for (let t: number = 0; t < terms.length; ++t) {
              const [u, share] = terms[t]!;
              const lu: number = colToLocal[u]!;
              subRow[lu] = subRow[lu]! + share;
            }
          }
        } else {
          const src: Float64Array =
            spec.kind === "rows" ? spec.rows[origRow]! : spec.matrix;
          const offset: number = spec.kind === "rows" ? 0 : size * origRow;
          for (let j: number = 0; j < cSize; ++j)
            subRow[j] = src[offset + cols[j]!]!;
        }
        cMatrix[i] = subRow;
      }
      cGlobalRows.push(gRows);
      cRanks.push({
        kind: "rows",
        rows: cMatrix,
        ...(spec.kind === "rows" && spec.sides !== undefined
          ? { sides: Int8Array.from(localRows, (row) => spec.sides![row]!) }
          : {}),
        lower: cLower,
        upper: cUpper,
        weights: cRowWeights,
      });
    }

    const cProps = {
      ...(props.work && { work: props.work }),
      size: cSize,
      ranks: cRanks,
      weights: cWeights,
      rounds,
      ...(tolerance !== undefined ? { tolerance } : {}),
      ...(miss !== undefined ? { miss } : {}),
    };
    activeComps.push({
      cols: Int32Array.from(cols),
      globalRows: cGlobalRows,
      props: cProps,
      state: loadStructuredRanks(cProps, true, rankScales),
    });
  }

  // Advance all active components rank-by-rank together.
  let stopped: "settled" | "rounds" = "settled";
  let open: number = 0;
  let completedRanks: number = rankCount;
  let totalChanges: number = 0;
  let rank0Apart: boolean = true;

  for (let rank: number = 0; rank < rankCount; ++rank) {
    // A component without a row in this rank stays as it is.
    const snapshots: (ICompSnapshot | null)[] = activeComps.map(({ state }) =>
      state.ends[rank] === state.ends[rank + 1]
        ? null
        : ({
            vector: state.vector.slice(),
            active: state.active.slice(),
            multipliers: state.multipliers.slice(),
            status: state.status.slice(),
          }),
    );
    const endedByComp: ("exact" | "met" | "none" | "rounds")[] = new Array(
      activeComps.length,
    ).fill("met");

    let rank0Failed: boolean =
      rank === 0 &&
      zeroRankRows[0]!.some((row) => {
        const spec0: IStructuredRank = ranks[0]!;
        const w: number =
          spec0.kind !== "room" && spec0.weights !== null
            ? spec0.weights[row]!
            : 1;
        return w > 0 && (spec0.lower[row]! > 0 || spec0.upper[row]! < 0);
      });
    let hitRounds: boolean = false;

    const runRankPass = (r: number): void => {
      for (let c: number = 0; c < activeComps.length; ++c) {
        const comp: IActiveComponent = activeComps[c]!;
        const { state } = comp;
        const start: number = state.ends[r]!;
        const end: number = state.ends[r + 1]!;
        if (start === end) continue;
        if (state.settled === state.size) {
          for (let row: number = start; row < end; ++row)
            state.misses[row] =
              state.most[row]! < 0
                ? -state.most[row]!
                : state.least[row]! > 0
                  ? -state.least[row]!
                  : 0;
          continue;
        }
        const prevChanges: number = state.changes;
        state.limit = rounds - totalChanges + prevChanges;
        const spec: IStructuredRank = ranks[r]!;
        const ended: "exact" | "met" | "none" | "rounds" =
          r === 0 && rank0Apart
            ? leastDistance(state, end)
            : serveRank(
                state,
                start,
                end,
                spec.kind === "rows" && spec.damp?.(comp.cols, end - start),
                sidesOf(comp.props.ranks[r]!),
              );
        totalChanges += state.changes - prevChanges;
        endedByComp[c] = ended;
        if (ended === "none") {
          rank0Failed = true;
          return;
        }
        if (ended === "rounds") {
          hitRounds = true;
          return;
        }
      }
    };

    runRankPass(rank);

    if (rank === 0 && rank0Failed && rank0Apart) {
      rank0Apart = false;
      hitRounds = false;
      for (let c: number = 0; c < activeComps.length; ++c) {
        const comp: IActiveComponent = activeComps[c]!;
        // A contradiction makes the first rank soft. Its independent
        // blocks cannot trade residuals, so each needs its own scale.
        comp.state = loadStructuredRanks(comp.props, false, rankScales, true);
        snapshots[c] = {
          vector: comp.state.vector.slice(),
          active: [],
          multipliers: [],
          status: comp.state.status.slice(),
        };
        endedByComp[c] = "met";
      }
      runRankPass(0);
    }

    if (hitRounds) {
      for (let c: number = 0; c < activeComps.length; ++c) {
        const { state } = activeComps[c]!;
        const snap: ICompSnapshot | null = snapshots[c]!;
        if (snap === null) continue;
        state.vector.set(snap.vector);
        state.active = snap.active;
        state.multipliers = snap.multipliers;
        state.status.set(snap.status);
      }
      stopped = "rounds";
      completedRanks = rank;
      break;
    }

    // Check global miss across all components and all-zero rows in `rank`.
    let anyMissed: boolean = pressures && zeroRankRows[rank]!.some((row) => {
      const spec: IStructuredRank = ranks[rank]!;
      const share: number =
        spec.kind !== "room" && spec.weights !== null
          ? Math.sqrt(spec.weights[row]!)
          : 1;
      const factor: number = share * rankScales[rank]!;
      if (factor <= 0) return false;
      const lo: number = spec.lower[row]! * factor;
      const hi: number = spec.upper[row]! * factor;
      const miss: number = hi < 0 ? -hi : lo > 0 ? -lo : 0;
      return Math.abs(miss) > RANKED_LIMITS.missed;
    });
    const compSlopes: (Float64Array | null)[] = new Array(
      activeComps.length,
    ).fill(null);
    for (let c: number = 0; pressures && c < activeComps.length; ++c) {
      const { state } = activeComps[c]!;
      const start: number = state.ends[rank]!;
      const end: number = state.ends[rank + 1]!;
      if (start === end) continue;
      const slope: Float64Array = new Float64Array(state.size);
      let hasMiss: boolean = false;
      let compMissed: boolean = false;
      for (let row: number = start; row < end; ++row) {
        const miss: number = state.misses[row]!;
        if (miss === 0) continue;
        hasMiss = true;
        compMissed ||= Math.abs(miss) > RANKED_LIMITS.missed;
        accumulateSlope(state, row, miss, slope);
      }
      if (hasMiss) compSlopes[c] = slope;
      if (compMissed) anyMissed = true;
    }
    if (anyMissed) {
      for (let c: number = 0; c < activeComps.length; ++c) {
        const slope: Float64Array | null = compSlopes[c]!;
        if (slope === null) continue;
        const { state } = activeComps[c]!;
        const start: number = state.ends[rank]!;
        measurePressures(
          state,
          state.ends[open]!,
          start,
          slope,
          Float64Array.from(
            state.active,
            (row: number, position: number): number =>
              state.soft[row]
                ? 0
                : -RANKED_LIMITS.softness * state.multipliers[position]!,
          ),
          state.scales[rank]!,
        );
      }
      open = rank;
    }

    for (let c: number = 0; c < activeComps.length; ++c) {
      const { state } = activeComps[c]!;
      const start: number = state.ends[rank]!;
      const end: number = state.ends[rank + 1]!;
      if (start === end) continue;
      const ended: "exact" | "met" | "none" | "rounds" = endedByComp[c]!;
      lockAndSettle(state, start, end, ended, rank < rankCount - 1);
    }
  }

  // Finalize each component and scatter into global step, status, and pressures.
  const step: Float64Array = new Float64Array(size);
  const globalStatus: Uint8Array = new Uint8Array(totalRowCount);
  const globalPressures: Float64Array = new Float64Array(totalRowCount);

  for (let c: number = 0; c < activeComps.length; ++c) {
    const { cols, globalRows, state } = activeComps[c]!;
    if (pressures) finalizeComponentPressures(state, open, completedRanks, props.unit);
    const localStep: Float64Array = unreflectStep(state);
    for (let i: number = 0; i < cols.length; ++i)
      step[cols[i]!] = localStep[i]!;
    for (let rank: number = 0; rank < rankCount; ++rank) {
      const gRows: Int32Array = globalRows[rank]!;
      const cStart: number = state.ends[rank]!;
      for (let i: number = 0; i < gRows.length; ++i) {
        const gRow: number = gRows[i]!;
        const cRow: number = cStart + i;
        globalStatus[gRow] = state.status[cRow]!;
        if (rank < completedRanks)
          globalPressures[gRow] = state.pressures[cRow]!;
      }
    }
  }

  return buildFinalStep(
    size,
    ranks,
    ends,
    origFirst,
    origLast,
    step,
    globalStatus,
    pressures ? globalPressures : null,
    totalChanges,
    stopped,
  );
}

function solveSingleComponent(
  props: IStructuredProps,
  ends: Int32Array,
  invSqrtWeights: Float64Array,
  origFirst: Int32Array,
  origLast: Int32Array,
  columns: readonly number[],
): AutoMovieKinematicsRankedProgram.IStep {
  const { size, ranks } = props;
  const rankCount: number = ranks.length;
  let state: IRankedState = loadStructuredRanks(props, true, undefined, false, ends, invSqrtWeights);
  if (props.start?.[0]) startFirst(state, props.start[0]);
  let stopped: "settled" | "rounds" = "settled";
  let open: number = 0;
  let completedRanks: number = rankCount;

  for (let rank: number = 0; rank < rankCount; ++rank) {
    let start: number = state.ends[rank]!;
    const end: number = state.ends[rank + 1]!;
    if (start === end) continue;
    let ended: "exact" | "met" | "none" | "rounds" = "met";
    if (state.settled === size) {
      for (let row: number = start; row < end; ++row)
        state.misses[row] =
          state.most[row]! < 0
            ? -state.most[row]!
            : state.least[row]! > 0
              ? -state.least[row]!
              : 0;
    } else {
      const beforeVector: Float64Array = state.vector.slice();
      let beforeActive: number[] = state.active.slice();
      let beforeMultipliers: number[] = state.multipliers.slice();
      let beforeStatus: Uint8Array = state.status.slice();
      const spec: IStructuredRank = ranks[rank]!;
      ended = rank === 0
        ? leastDistance(state, end)
        : serveRank(state, start, end, spec.kind === "rows" && spec.damp?.(columns, end - start), sidesOf(spec));
      if (ended === "none") {
        const { changes } = state;
        state = loadStructuredRanks(props, false, undefined, false, ends, invSqrtWeights);
        state.changes = changes;
        // A started row belongs to the state that is left behind.
        beforeActive = [];
        beforeMultipliers = [];
        beforeStatus = state.status.slice();
        start = 0;
        ended = serveRank(state, start, end);
      }
      if (ended === "rounds") {
        state.vector.set(beforeVector);
        state.active = beforeActive;
        state.multipliers = beforeMultipliers;
        state.status.set(beforeStatus);
        stopped = "rounds";
        completedRanks = rank;
        break;
      }
    }

    const slope: Float64Array = new Float64Array(
      props.pressures === false ? 0 : size,
    );
    let missed: boolean = false;
    for (let row: number = start; props.pressures !== false && row < end; ++row) {
      const miss: number = state.misses[row]!;
      if (miss === 0) continue;
      missed ||= Math.abs(miss) > RANKED_LIMITS.missed;
      accumulateSlope(state, row, miss, slope);
    }
    if (missed) {
      measurePressures(
        state,
        state.ends[open]!,
        start,
        slope,
        Float64Array.from(
          state.active,
          (row: number, position: number): number =>
            state.soft[row]
              ? 0
              : -RANKED_LIMITS.softness * state.multipliers[position]!,
        ),
        state.scales[rank]!,
      );
      open = rank;
    }

    lockAndSettle(state, start, end, ended, rank < rankCount - 1);
  }

  let pressures: Float64Array | null = null;
  if (props.pressures !== false) {
    finalizeComponentPressures(state, open, completedRanks, props.unit);
    pressures = completedRanks === rankCount
      ? state.pressures
      : state.pressures.map((value, row) =>
          row < ends[completedRanks]! ? value : 0,
        );
  }
  const step: Float64Array = unreflectStep(state);
  return buildFinalStep(
    size,
    ranks,
    ends,
    origFirst,
    origLast,
    step,
    state.status,
    pressures,
    state.changes,
    stopped,
  );
}

function accumulateSlope(
  state: IRankedState,
  row: number,
  miss: number,
  slope: Float64Array,
): void {
  const entries: Float64Array | null = state.rows[row]!;
  if (entries === null) {
    const col: number = state.diagCol[row]!;
    if (col >= 0) slope[col] = slope[col]! + miss * state.diagVal[row]!;
    return;
  }
  const lo: number = state.rowFirst[row]!;
  const hi: number = state.rowLast[row]!;
  for (let column: number = lo; column <= hi; ++column)
    slope[column] = slope[column]! + miss * entries[column]!;
}

function lockAndSettle(
  state: IRankedState,
  start: number,
  end: number,
  ended: "exact" | "met" | "none" | "rounds",
  hasMoreRanks: boolean,
): void {
  const { least, most, held, soft, side, misses, active, multipliers } = state;
  for (let position: number = 0; position < active.length; ++position) {
    const row: number = active[position]!;
    const miss: number = soft[row] ? misses[row]! : 0;
    const costs: number = Math.abs(
      soft[row] ? miss : RANKED_LIMITS.softness * multipliers[position]!,
    );
    if (
      most[row]! - least[row]! < RANKED_LIMITS.width ||
      (ended === "exact" && costs > RANKED_LIMITS.pressing)
    ) {
      const value: number = (side[row]! < 0 ? least[row]! : most[row]!) + miss;
      least[row] = value;
      most[row] = value;
      held[row] = 1;
    } else if (miss < -RANKED_LIMITS.violation) {
      least[row] = least[row]! + miss;
    } else if (miss > RANKED_LIMITS.violation) {
      most[row] = most[row]! + miss;
    }
  }
  soft.fill(0, start, end);
  if (hasMoreRanks && state.settled < state.size) settleRows(state);
}

/** Write what the ranks from the last missed one on cost the shortest step. Only these pressures count in `unit`. */
function finalizeComponentPressures(
  state: IRankedState,
  open: number,
  completedRanks: number,
  unit: number = 1,
): void {
  const { rows, rowFirst, rowLast, active, settled, size, vector, ends, factor } = state;
  const loads: Float64Array = new Float64Array(active.length);
  if (settled < size && active.length > 0) {
    // No rank is served any more, so its factor is free for the rows without their softness.
    factor.reset(size - settled);
    const free: number[] = [];
    for (let position: number = 0; position < active.length; ++position) {
      const row: number = active[position]!;
      factor.addRow(
        rows[row]!.subarray(settled),
        0,
        rowFirst[row]! - settled,
        rowLast[row]! - settled,
      );
      if (factor.singularIndex < 0) free.push(position);
      else factor.removeRow(factor.singularIndex);
    }
    const balance: Float64Array = new Float64Array(free.length);
    for (let i: number = 0; i < free.length; ++i) {
      const row: number = active[free[i]!]!;
      const entries: Float64Array = rows[row]!;
      const lo: number = Math.max(settled, rowFirst[row]!);
      const hi: number = rowLast[row]!;
      let sum: number = 0;
      for (let column: number = lo; column <= hi; ++column)
        sum += entries[column]! * vector[column]!;
      balance[i] = sum;
    }
    factor.solve(balance, balance);
    for (let place: number = 0; place < free.length; ++place)
      loads[free[place]!] = balance[place]!;
  }
  const toRow: number = ends[completedRanks]!;
  const fromRow: number = ends[open]!;
  if (fromRow >= toRow) return;
  measurePressures(state, fromRow, toRow, vector, loads, 1);
  if (unit === 1) return;
  const { pressures } = state;
  for (let row: number = fromRow; row < toRow; ++row)
    pressures[row] = pressures[row]! * unit;
}

function unreflectStep(state: IRankedState): Float64Array {
  const { vector, reflections, invSqrtWeights, size } = state;
  const step: Float64Array = vector.slice();
  for (let index: number = reflections.length - 1; index >= 0; --index) {
    const reflection = reflections[index]!;
    if (reflection.kind === "flip") {
      step[reflection.at] = -step[reflection.at]!;
    } else if (reflection.kind === "swap") {
      const { at, col, sign } = reflection;
      const a: number = step[at]!;
      const b: number = step[col]!;
      step[at] = sign * b;
      step[col] = sign * a;
    } else {
      const { cols, values, factor } = reflection;
      const k: number = cols.length;
      let sum: number = 0;
      for (let p: number = 0; p < k; ++p) sum += values[p]! * step[cols[p]!]!;
      if (sum !== 0) {
        sum *= factor;
        for (let p: number = 0; p < k; ++p) {
          const col: number = cols[p]!;
          step[col] = step[col]! - sum * values[p]!;
        }
      }
    }
  }
  for (let column: number = 0; column < size; ++column)
    step[column] = step[column]! * invSqrtWeights[column]!;
  return step;
}

function buildFinalStep(
  size: number,
  ranks: readonly IStructuredRank[],
  ends: Int32Array,
  origFirst: Int32Array,
  origLast: Int32Array,
  step: Float64Array,
  status: Uint8Array,
  pressures: Float64Array | null,
  rounds: number,
  stopped: "settled" | "rounds",
): AutoMovieKinematicsRankedProgram.IStep {
  const atBounds: Int32Array[] = [];
  const missed: Float64Array[] = ranks.map(
    (spec: IStructuredRank, rank: number): Float64Array => {
      const held: number[] = [];
      const rankStart: number = ends[rank]!;
      const answer: Float64Array = spec.lower.map(
        (least: number, row: number): number => {
          const most: number = spec.upper[row]!;
          const globalRow: number = rankStart + row;
          let value: number = 0;
          if (spec.kind === "room") {
            if (row < size) {
              value = step[row]!;
            } else {
              const terms = spec.lines[row - size]!;
              for (let t: number = 0; t < terms.length; ++t) {
                const [u, share] = terms[t]!;
                value += share * step[u]!;
              }
            }
          } else {
            const lo: number = origFirst[globalRow]!;
            const hi: number = origLast[globalRow]!;
            const src: Float64Array =
              spec.kind === "rows" ? spec.rows[row]! : spec.matrix;
            const offset: number = spec.kind === "rows" ? 0 : size * row;
            if (lo === hi) value = src[offset + lo]! * step[lo]!;
            else
              for (let column: number = lo; column <= hi; ++column)
                value += src[offset + column]! * step[column]!;
          }
          // Dimensionless 1e-9 relative bound-contact threshold (matching RANKED_LIMITS.missed) marks rows resting on a bound for active-set warm starts.
          if (
            (stopped === "settled" && status[globalRow] !== 0) ||
            value <= least + 1e-9 * Math.max(1, Math.abs(least)) ||
            value >= most - 1e-9 * Math.max(1, Math.abs(most))
          )
            held.push(row);
          return value < least ? value - least : value > most ? value - most : 0;
        },
      );
      atBounds.push(Int32Array.from(held));
      return answer;
    },
  );
  return {
    step,
    missed,
    active: atBounds,
    pressures: pressures === null
      ? []
      : atBounds.map((held: Int32Array, rank: number): Float64Array =>
          Float64Array.from(
            held,
            (row: number): number => pressures[ends[rank]! + row]!,
          ),
        ),
    rounds,
    stopped,
  };
}

function finalizeEmpty(
  ranks: readonly IStructuredRank[],
  ends: Int32Array,
): AutoMovieKinematicsRankedProgram.IStep {
  return buildFinalStep(
    0,
    ranks,
    ends,
    new Int32Array(ends[ranks.length]!),
    new Int32Array(ends[ranks.length]!).fill(-1),
    new Float64Array(0),
    new Uint8Array(ends[ranks.length]!),
    new Float64Array(ends[ranks.length]!),
    0,
    "settled",
  );
}

function sidesOf(rank: IStructuredRank): Int8Array | undefined {
  return rank.kind === "rows" ? rank.sides : undefined;
}

/** Reuse a complete first-rank hint only if it includes the cold entering row.
 * Choosing the same pivot and side preserves the cold solution on nearly tied bounds. */
function startFirst(state: IRankedState, rows: Int32Array): void {
  const end = state.ends[1] ?? 0;
  if (!rows.length || !end) return;
  let gap: number = RANKED_LIMITS.violation;
  let chosen = -1;
  for (let row = 0; row < end; ++row) {
    const miss = Math.max(state.least[row]!, -state.most[row]!);
    if (miss > 0 && !rows.includes(row)) return;
    if (miss > gap) {
      gap = miss;
      chosen = row;
    }
  }
  if (chosen < 0) return;
  state.side[chosen] = state.least[chosen]! > 0 ? -1 : 1;
  enterRow(state, chosen, 0);
}

interface IStructuredProps {
  readonly work?: IRankedState["work"];
  readonly start?: readonly Int32Array[];
  readonly size: number;
  readonly ranks: readonly IStructuredRank[];
  readonly weights: Float64Array;
  /** What `weights` were divided by, for the pressures of the shortest step. Absent, 1. */
  readonly unit?: number;
  readonly rounds: number;
  /** Part of the unknowns' own size, whatever the rows count in, that may stay undone. */
  readonly tolerance?: number;
  /** Greatest miss of a row, in its own unit, that the softness may leave. */
  readonly miss?: number;
  /** Whether the pressures are told. They cost a factor of their own. Absent, they are. */
  readonly pressures?: boolean;
}

interface IActiveComponent {
  readonly cols: Int32Array;
  readonly globalRows: readonly Int32Array[];
  readonly props: IStructuredProps;
  state: IRankedState;
}

interface ICompSnapshot {
  readonly vector: Float64Array;
  readonly active: number[];
  readonly multipliers: number[];
  readonly status: Uint8Array;
}
