import { AutoMovieGeometryDenseLinearAlgebraOperations } from "@automovie/geometry";

import type { AutoMovieKinematicsRankedProgram } from "../../services/AutoMovieKinematicsRankedProgram";
import type { IRankedState } from "./IRankedState";
import type { IStructuredRank } from "./IStructuredRank";
import { RANKED_LIMITS } from "./RANKED_LIMITS";
import { leastDistance } from "./leastDistance";
import { loadStructuredRanks } from "./loadStructuredRanks";
import { measurePressures } from "./measurePressures";
import { serveRank } from "./serveRank";
import { settleRows } from "./settleRows";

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
export function solveStructuredRanks(
  props: IStructuredProps,
): AutoMovieKinematicsRankedProgram.IStep {
  const { size, ranks, weights, rounds, tolerance } = props;
  const rankCount: number = ranks.length;
  const ends: Int32Array = new Int32Array(rankCount + 1);
  for (let r: number = 0; r < rankCount; ++r)
    ends[r + 1] = ends[r]! + ranks[r]!.lower.length;
  const totalRowCount: number = ends[rankCount]!;

  if (size === 0)
    return finalizeEmpty(ranks, ends);

  const invSqrtWeights: Float64Array = new Float64Array(size);
  for (let c: number = 0; c < size; ++c)
    invSqrtWeights[c] = 1 / Math.sqrt(weights[c]!);

  // Union-find over unknowns + global per-rank norms + per-row first/last non-zero column.
  const parent: Int32Array = new Int32Array(size);
  for (let c: number = 0; c < size; ++c) parent[c] = c;
  const find = (x: number): number => {
    let root: number = x;
    while (parent[root] !== root) root = parent[root]!;
    let cur: number = x;
    while (parent[cur] !== root) {
      const next: number = parent[cur]!;
      parent[cur] = root;
      cur = next;
    }
    return root;
  };
  let unionCount: number = 0;
  const unionCols = (a: number, b: number): void => {
    const ra: number = find(a);
    const rb: number = find(b);
    if (ra !== rb) {
      parent[rb] = ra;
      ++unionCount;
    }
  };

  const origFirst: Int32Array = new Int32Array(totalRowCount);
  const origLast: Int32Array = new Int32Array(totalRowCount);
  const rankScales: Float64Array = new Float64Array(rankCount);
  const lineScratch: Float64Array = new Float64Array(size);
  const lineTouched: number[] = [];

  for (let rank: number = 0; rank < rankCount; ++rank) {
    const spec: IStructuredRank = ranks[rank]!;
    const start: number = ends[rank]!;
    let maxNorm: number = 0;

    if (spec.kind === "room") {
      for (let u: number = 0; u < size; ++u) {
        const gRow: number = start + u;
        origFirst[gRow] = u;
        origLast[gRow] = u;
        const val: number = invSqrtWeights[u]!;
        if (val > maxNorm) maxNorm = val;
      }
      for (let l: number = 0; l < spec.lines.length; ++l) {
        const gRow: number = start + size + l;
        const terms = spec.lines[l]!;
        lineTouched.length = 0;
        for (let t: number = 0; t < terms.length; ++t) {
          const [u, share] = terms[t]!;
          if (lineScratch[u] === 0) lineTouched.push(u);
          lineScratch[u] = lineScratch[u]! + share;
        }
        let firstNz: number = size;
        let lastNz: number = -1;
        let peak: number = 0;
        for (let t: number = 0; t < lineTouched.length; ++t) {
          const u: number = lineTouched[t]!;
          const raw: number = lineScratch[u]!;
          if (raw === 0) continue;
          if (u < firstNz) firstNz = u;
          if (u > lastNz) lastNz = u;
          const absVal: number = Math.abs(raw * invSqrtWeights[u]!);
          if (absVal > peak) peak = absVal;
        }
        origFirst[gRow] = firstNz;
        origLast[gRow] = lastNz;
        if (firstNz <= lastNz && peak > 0) {
          let sumSq: number = 0;
          for (let t: number = 0; t < lineTouched.length; ++t) {
            const u: number = lineTouched[t]!;
            const raw: number = lineScratch[u]!;
            if (raw === 0) continue;
            if (u !== firstNz) unionCols(firstNz, u);
            const ratio: number = (raw * invSqrtWeights[u]!) / peak;
            sumSq += ratio * ratio;
          }
          const norm: number = peak * Math.sqrt(sumSq);
          if (norm > maxNorm) maxNorm = norm;
        }
        for (let t: number = 0; t < lineTouched.length; ++t)
          lineScratch[lineTouched[t]!] = 0;
      }
    } else {
      const shares: Float64Array | null = spec.weights;
      const rowCount: number = spec.lower.length;
      for (let row: number = 0; row < rowCount; ++row) {
        const gRow: number = start + row;
        const share: number = shares ? Math.sqrt(shares[row]!) : 1;
        const src: Float64Array =
          spec.kind === "rows" ? spec.rows[row]! : spec.matrix;
        const offset: number = spec.kind === "rows" ? 0 : size * row;
        let firstNz: number = size;
        let lastNz: number = -1;
        let peak: number = 0;
        for (let c: number = 0; c < size; ++c) {
          const raw: number = src[offset + c]!;
          if (raw === 0) continue;
          if (firstNz === size) firstNz = c;
          else unionCols(firstNz, c);
          lastNz = c;
          if (share !== 0) {
            const absVal: number = Math.abs(
              share * (raw * invSqrtWeights[c]!),
            );
            if (absVal > peak) peak = absVal;
          }
        }
        origFirst[gRow] = firstNz;
        origLast[gRow] = lastNz;
        if (share !== 0 && peak > 0) {
          let sumSq: number = 0;
          for (let c: number = firstNz; c <= lastNz; ++c) {
            const raw: number = src[offset + c]!;
            if (raw === 0) continue;
            const ratio: number =
              (share * (raw * invSqrtWeights[c]!)) / peak;
            sumSq += ratio * ratio;
          }
          const norm: number = peak * Math.sqrt(sumSq);
          if (norm > maxNorm) maxNorm = norm;
        }
      }
    }
    rankScales[rank] = maxNorm > 0 ? 1 / maxNorm : 1;
  }

  // Single coupled component: solve directly without component gather/scatter.
  if (unionCount === size - 1)
    return solveSingleComponent(props, ends, origFirst, origLast);

  // Partition unknowns into independent components in strict ascending column order.
  const rootToComp: Map<number, number> = new Map();
  const compColsList: number[][] = [];
  const colToComp: Int32Array = new Int32Array(size);
  const colToLocal: Int32Array = new Int32Array(size);
  for (let c: number = 0; c < size; ++c) {
    const root: number = find(c);
    let compId: number | undefined = rootToComp.get(root);
    if (compId === undefined) {
      compId = compColsList.length;
      rootToComp.set(root, compId);
      compColsList.push([]);
    }
    const cols: number[] = compColsList[compId]!;
    colToComp[c] = compId;
    colToLocal[c] = cols.length;
    cols.push(c);
  }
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
    const cols: number[] = compColsList[compId]!;
    const byRank: number[][] = compRankRows[compId]!;
    let totalCompRows: number = 0;
    for (let r: number = 0; r < rankCount; ++r) totalCompRows += byRank[r]!.length;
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
        if (cRowWeights !== null && spec.kind !== "room" && spec.weights !== null)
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
        lower: cLower,
        upper: cUpper,
        weights: cRowWeights,
      });
    }

    const cProps = {
      size: cSize,
      ranks: cRanks,
      weights: cWeights,
      rounds,
      ...(tolerance !== undefined ? { tolerance } : {}),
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
    const snapshots: ICompSnapshot[] = activeComps.map(({ state }) => ({
      vector: state.vector.slice(),
      active: state.active.slice(),
      multipliers: state.multipliers.slice(),
      status: state.status.slice(),
    }));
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
        const ended: "exact" | "met" | "none" | "rounds" =
          r === 0 && rank0Apart
            ? leastDistance(state, end)
            : serveRank(state, start, end);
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
        comp.state = loadStructuredRanks(comp.props, false, rankScales);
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
        const snap: ICompSnapshot = snapshots[c]!;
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
    let anyMissed: boolean = zeroRankRows[rank]!.some((row) => {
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
    for (let c: number = 0; c < activeComps.length; ++c) {
      const { state } = activeComps[c]!;
      const start: number = state.ends[rank]!;
      const end: number = state.ends[rank + 1]!;
      if (start === end) continue;
      const slope: Float64Array = new Float64Array(state.size);
      let compMissed: boolean = false;
      for (let row: number = start; row < end; ++row) {
        const miss: number = state.misses[row]!;
        if (miss === 0) continue;
        compMissed ||= Math.abs(miss) > RANKED_LIMITS.missed;
        accumulateSlope(state, row, miss, slope);
      }
      if (compMissed) {
        anyMissed = true;
        compSlopes[c] = slope;
      }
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
    finalizeComponentPressures(state, open, completedRanks);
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
    globalPressures,
    totalChanges,
    stopped,
  );
}

function solveSingleComponent(
  props: IStructuredProps,
  ends: Int32Array,
  origFirst: Int32Array,
  origLast: Int32Array,
): AutoMovieKinematicsRankedProgram.IStep {
  const { size, ranks } = props;
  const rankCount: number = ranks.length;
  let state: IRankedState = loadStructuredRanks(props, true);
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
      const beforeActive: number[] = state.active.slice();
      const beforeMultipliers: number[] = state.multipliers.slice();
      const beforeStatus: Uint8Array = state.status.slice();
      ended =
        rank === 0 ? leastDistance(state, end) : serveRank(state, start, end);
      if (ended === "none") {
        const { changes } = state;
        state = loadStructuredRanks(props, false);
        state.changes = changes;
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

    const slope: Float64Array = new Float64Array(size);
    let missed: boolean = false;
    for (let row: number = start; row < end; ++row) {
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

  finalizeComponentPressures(state, open, completedRanks);
  const step: Float64Array = unreflectStep(state);
  const pressures: Float64Array =
    completedRanks === rankCount
      ? state.pressures
      : state.pressures.map((value, row) =>
          row < ends[completedRanks]! ? value : 0,
        );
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
  active.forEach((row: number, position: number): void => {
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
  });
  soft.fill(0, start, end);
  if (hasMoreRanks && state.settled < state.size) settleRows(state);
}

function finalizeComponentPressures(
  state: IRankedState,
  open: number,
  completedRanks: number,
): void {
  const { rows, active, settled, size, vector, ends } = state;
  const loads: Float64Array = new Float64Array(active.length);
  if (settled < size && active.length > 0) {
    const factor: AutoMovieGeometryDenseLinearAlgebraOperations.IIncrementalLdlFactor =
      AutoMovieGeometryDenseLinearAlgebraOperations.prepareIncrementalLdl({
        maxDimension: size - settled,
        maxActive: active.length,
      });
    const free: number[] = [];
    active.forEach((row: number, position: number): void => {
      factor.addRow(rows[row]!.subarray(settled));
      if (factor.singularIndex < 0) free.push(position);
      else factor.removeRow(factor.singularIndex);
    });
    const balance: Float64Array = Float64Array.from(
      free,
      (position: number): number => {
        const entries: Float64Array = rows[active[position]!]!;
        let sum: number = 0;
        for (let column: number = settled; column < size; ++column)
          sum += entries[column]! * vector[column]!;
        return sum;
      },
    );
    factor.solve(balance, balance);
    free.forEach((position: number, place: number): void => {
      loads[position] = balance[place]!;
    });
  }
  const toRow: number = ends[completedRanks]!;
  if (ends[open]! < toRow)
    measurePressures(state, ends[open]!, toRow, vector, loads, 1);
}

function unreflectStep(state: IRankedState): Float64Array {
  const { vector, reflections, invSqrtWeights, size } = state;
  const step: Float64Array = vector.slice();
  for (let index: number = reflections.length - 1; index >= 0; --index) {
    const { at, vector: mirror, factor } = reflections[index]!;
    let sum: number = 0;
    for (let entry: number = 0; entry < mirror.length; ++entry)
      sum += mirror[entry]! * step[at + entry]!;
    sum *= factor;
    for (let entry: number = 0; entry < mirror.length; ++entry)
      step[at + entry] = step[at + entry]! - sum * mirror[entry]!;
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
  pressures: Float64Array,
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
    pressures: atBounds.map(
      (held: Int32Array, rank: number): Float64Array =>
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

interface IStructuredProps {
  readonly size: number;
  readonly ranks: readonly IStructuredRank[];
  readonly weights: Float64Array;
  readonly rounds: number;
  readonly tolerance?: number;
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
