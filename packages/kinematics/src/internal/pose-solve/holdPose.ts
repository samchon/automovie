import { AT_BOUND } from "./AT_BOUND";
import { AT_LIMIT } from "./AT_LIMIT";
import type { IPoseHold } from "./IPoseHold";
import type { IPoseProblem } from "./IPoseProblem";
import type { IPoseRow } from "./IPoseRow";
import type { IPoseState } from "./IPoseState";
import { boundFlags } from "./boundFlags";

/**
 * Find what holds a pose back that meets all of its rows.
 *
 * At rest the slope of the cost is balanced by loads of the rows and by the bounds of the
 * unknowns. All that stand at a bound are taken first, and the one that pulls most to the
 * wrong side is left out until none does.
 *
 * Maintains the active-set Gram matrix, right-hand side, and Cholesky factor incrementally
 * via rank-1 updates on row removal and unknown release instead of rebuilding from scratch.
 */
export function holdPose(
  { freedoms }: Pick<IPoseProblem, "freedoms">,
  { rows, ease, box }: Pick<IPoseState, "rows" | "ease" | "box">,
): IPoseHold {
  const count: number = freedoms.length;
  const { weights, offsets } = ease;
  const slope: Float64Array = new Float64Array(count);
  for (let u: number = 0; u < count; ++u) slope[u] = weights[u]! * offsets[u]!;
  const own: readonly Omit<IPoseHold.IHeldRow, "presses" | "load">[] = rows.flat().flatMap(
    (
      row: IPoseRow,
    ): readonly Omit<IPoseHold.IHeldRow, "presses" | "load">[] => {
      const { change, lower, upper, limit } = row;
      if (lower === upper) return [{ row, limit, change, side: 0 }];
      if (Math.abs(upper) <= AT_BOUND) return [{ row, limit, change, side: 1 }];
      return Math.abs(lower) <= AT_BOUND
        ? [{ row, limit, change, side: -1 }]
        : [];
    },
  );
  const joined: readonly Omit<IPoseHold.IHeldRow, "presses" | "load">[] = box.lines.filter((
    { room },
  ) => room <= AT_LIMIT).map(
    ({ terms, limit }) => {
      const change: Float64Array = new Float64Array(count);
      for (const [unknown, share] of terms)
        change[unknown] = change[unknown]! + share;
      return { row: null, limit, change, side: 1 };
    },
  );
  const held = [...own, ...joined];
  const { atLeast, atMost } = boundFlags(freedoms, box);

  // At zero slope only equations press. A nonzero slope can have a square that rounds to zero.
  if (slope.every((pull) => pull === 0))
    return {
      rows: held.map((one): IPoseHold.IHeldRow => ({
        ...one, presses: one.side === 0, load: 0,
      })),
      pressed: new Int8Array(count),
      atLeast,
      atMost,
    };
  const { bends } = ease;
  let sizeSq: number = 0;
  for (let u: number = 0; u < count; ++u) {
    const pull: number = slope[u]!;
    sizeSq += (pull * pull) / bends[u]!;
  }
  const size: number = Math.sqrt(sizeSq);
  const presses: boolean[] = held.map((): boolean => true);
  const pressed: Int8Array = Int8Array.from(freedoms, (
    _: IPoseProblem.IFreedom,
    unknown: number,
  ): number => {
    if (atLeast[unknown] === 0) return atMost[unknown]!;
    // Between two equal bounds the slope itself tells which one holds it.
    return atMost[unknown] === 1 && slope[unknown]! < 0 ? 1 : -1;
  });
  const loads: Float64Array = new Float64Array(held.length);

  // Build compact non-zero column lists per held row and per unknown once.
  const rowNnz: Int32Array[] = new Array(held.length);
  const colRows: number[][] = Array.from({ length: count }, () => []);
  for (let r: number = 0; r < held.length; ++r) {
    const ch: Float64Array = held[r]!.change;
    const idx: number[] = [];
    for (let u: number = 0; u < count; ++u) {
      if (ch[u] !== 0) {
        idx.push(u);
        colRows[u]!.push(r);
      }
    }
    rowNnz[r] = Int32Array.from(idx);
  }

  const invBends: Float64Array = new Float64Array(count);
  const easedSlope: Float64Array = new Float64Array(count);
  for (let u: number = 0; u < count; ++u) {
    const inv: number = 1 / bends[u]!;
    invBends[u] = inv;
    easedSlope[u] = slope[u]! * inv;
  }
  const work: Float64Array = new Float64Array(count);

  /** How hard the slope and the loads of the rows draw an unknown up, counted against its cost. */
  const pullOf = (unknown: number): number => {
    let sum: number = 0;
    for (const index of colRows[unknown]!) {
      const load: number = loads[index]!;
      if (load !== 0) sum += load * held[index]!.change[unknown]!;
    }
    return (sum - slope[unknown]!) / Math.sqrt(bends[unknown]!);
  };

  // Even a clamped column can join rows when it is released. Different
  // components never change one another's pulls. Keep the global threshold
  // and the original order inside each component for ties and repeated rows.
  const seen = new Uint8Array(held.length);
  const taken = new Uint8Array(count);
  for (let start = 0; start < held.length; ++start) {
    if (seen[start]) continue;
    const active: number[] = [start];
    const columns: number[] = [];
    seen[start] = 1;
    for (let next = 0; next < active.length; ++next)
      for (const column of rowNnz[active[next]!]!) {
        if (taken[column]) continue;
        taken[column] = 1;
        columns.push(column);
        for (const other of colRows[column]!) {
          if (seen[other]) continue;
          seen[other] = 1;
          active.push(other);
        }
      }
    solveBlock(
      active.sort((a, b) => a - b),
      columns.sort((a, b) => a - b),
    );
  }
  for (let u = 0; u < count; ++u)
    if (!taken[u] && pressed[u] !== 0 && !(atLeast[u] && atMost[u]) &&
      -pressed[u]! * pullOf(u) >= -PRESSES * size)
      pressed[u] = 0;

  function solveBlock(active: number[], columns: readonly number[]): void {
    // Build initial active Gram matrix G, RHS vector, and Cholesky factor L once.
    let m: number = active.length;
    const gram: Float64Array = new Float64Array(m * m);
    const rhs: Float64Array = new Float64Array(m);
    for (let i: number = 0; i < m; ++i) {
      const rA: number = active[i]!;
      const chA: Float64Array = held[rA]!.change;
      const idxA: Int32Array = rowNnz[rA]!;
      let rhsSum: number = 0;
      for (let k: number = 0; k < idxA.length; ++k) {
        const u: number = idxA[k]!;
        if (pressed[u] === 0) {
          const val: number = chA[u]!;
          work[u] = val * invBends[u]!;
          rhsSum += val * easedSlope[u]!;
        }
      }
      rhs[i] = rhsSum;
      for (let j: number = 0; j <= i; ++j) {
        const rB: number = active[j]!;
        const chB: Float64Array = held[rB]!.change;
        const idxB: Int32Array = rowNnz[rB]!;
        let sum: number = 0;
        for (let k: number = 0; k < idxB.length; ++k) {
          const u: number = idxB[k]!;
          sum += chB[u]! * work[u]!;
        }
        gram[m * i + j] = sum;
        gram[m * j + i] = sum;
      }
      for (let k: number = 0; k < idxA.length; ++k) work[idxA[k]!] = 0;
    }

    const lower: Float64Array = new Float64Array(m * m);
    const repeats: Uint8Array = new Uint8Array(m);
    factorRange(gram, lower, repeats, m, 0);

    const solveLower = (out: Float64Array): void => {
      for (let row: number = 0; row < m; ++row) {
        if (repeats[row] === 1) {
          out[row] = 0;
          continue;
        }
        let left: number = rhs[row]!;
        const rowOff: number = m * row;
        for (let inner: number = 0; inner < row; ++inner)
          left -= lower[rowOff + inner]! * out[inner]!;
        out[row] = left / lower[rowOff + row]!;
      }
      for (let row: number = m - 1; row >= 0; --row) {
        if (repeats[row] === 1) continue;
        let left: number = out[row]!;
        for (let inner: number = row + 1; inner < m; ++inner)
          left -= lower[m * inner + row]! * out[inner]!;
        out[row] = left / lower[m * row + row]!;
      }
    };

    const answer: Float64Array = new Float64Array(m);
    for (let left: number = m + columns.length; left >= 0; --left) {
      if (m > 0) solveLower(answer);
      for (let p: number = 0; p < m; ++p) loads[active[p]!] = answer[p]!;

      // Every pull is counted against the cost of the unknowns, so rows and bounds compare.
      let [worst, wrong]: [number, number] = [-1, PRESSES * size];
      let worstPos: number = -1;
      for (let p: number = 0; p < m; ++p) {
        const index: number = active[p]!;
        const { side } = held[index]!;
        if (side === 0) continue;
        const diag: number = gram[m * p + p]!;
        const pull: number = side *
          loads[index]! *
          (diag > 0 ? Math.sqrt(diag) : 0);
        // A load of no size holds nothing back either.
        if (pull > wrong || (worst < 0 && pull >= -PRESSES * size)) {
          worst = index;
          worstPos = p;
          wrong = Math.max(pull, wrong);
        }
      }
      for (const unknown of columns) {
        const side: number = pressed[unknown]!;
        // One that has no room at all stays where it is, whatever pulls at it.
        if (side === 0 || (atLeast[unknown] === 1 && atMost[unknown] === 1))
          continue;
        const pull: number = -side * pullOf(unknown);
        if (pull > wrong || (worst < 0 && pull >= -PRESSES * size)) {
          worst = held.length + unknown;
          worstPos = -1;
          wrong = Math.max(pull, wrong);
        }
      }
      if (worst < 0) break;

      if (worst < held.length) {
        // Case A: Drop active row at position `worstPos` with incremental trailing rank-1 update.
        presses[worst] = false;
        loads[worst] = 0;
        const k: number = worstPos;
        const nextM: number = m - 1;
        // Copy in ascending order. Each destination precedes or equals its
        // source, even after the stride shrinks. The solution is in loads now.
        const updateVec: Float64Array = answer;
        let trailingRepeat: boolean = false;
        for (let i: number = 0; i < nextM; ++i) {
          const srcI: number = i < k ? i : i + 1;
          rhs[i] = rhs[srcI]!;
          repeats[i] = repeats[srcI]!;
          if (i >= k) {
            if (repeats[srcI] === 1) trailingRepeat = true;
            updateVec[i] = lower[m * srcI + k]!;
          }
          for (let j: number = 0; j < nextM; ++j) {
            const srcJ: number = j < k ? j : j + 1;
            gram[nextM * i + j] = gram[m * srcI + srcJ]!;
            if (j <= i) lower[nextM * i + j] = lower[m * srcI + srcJ]!;
          }
        }
        active.splice(k, 1);
        m = nextM;
        if (m > k) {
          if (trailingRepeat || repeats[k] === 1)
            factorRange(gram, lower, repeats, m, k);
          else if (repeats[k] === 0)
            rankOneCholeskyUpdate(lower, repeats, m, k, updateVec);
        }
      } else {
        // Case B: Release clamped unknown `u` -> exact rank-1 positive addition to G and L.
        const u: number = worst - held.length;
        pressed[u] = 0;
        const invB: number = invBends[u]!;
        const scaleVec: number = Math.sqrt(invB);
        const easedS: number = easedSlope[u]!;
        const x: Float64Array = answer.fill(0, 0, m);
        let firstNonZero: number = -1;
        for (let i: number = 0; i < m; ++i) {
          const val: number = held[active[i]!]!.change[u]!;
          if (val !== 0) {
            if (firstNonZero < 0) firstNonZero = i;
            x[i] = val * scaleVec;
            rhs[i] = rhs[i]! + val * easedS;
          }
        }
        if (firstNonZero >= 0) {
          let hasRepeatAtOrAfter: boolean = false;
          for (let i: number = firstNonZero; i < m; ++i) {
            if (repeats[i] === 1) {
              hasRepeatAtOrAfter = true;
              break;
            }
          }
          for (let i: number = firstNonZero; i < m; ++i) {
            const xi: number = x[i]!;
            if (xi === 0) continue;
            for (let j: number = firstNonZero; j <= i; ++j) {
              const xj: number = x[j]!;
              if (xj === 0) continue;
              const add: number = xi * xj;
              gram[m * i + j] = gram[m * i + j]! + add;
              if (j !== i) gram[m * j + i] = gram[m * j + i]! + add;
            }
          }
          if (hasRepeatAtOrAfter)
            factorRange(gram, lower, repeats, m, firstNonZero);
          else rankOneCholeskyUpdate(lower, repeats, m, firstNonZero, x);
        }
      }
    }
  }

  // One without room was never let go. It presses only where the settled loads draw it to a side.
  for (let unknown: number = 0; unknown < count; ++unknown)
    if (atLeast[unknown] === 1 && atMost[unknown] === 1) {
      const pull: number = pullOf(unknown);
      pressed[unknown] = Math.abs(pull) > PRESSES * size ? Math.sign(pull) : 0;
    }
  return {
    rows: held.map(
      (one, index: number): IPoseHold.IHeldRow => ({
        ...one,
        presses: presses[index]!,
        load: loads[index]!,
      }),
    ),
    pressed,
    atLeast,
    atMost,
  };
}

/** Part of its first value below which a pivot belongs to a row that repeats others. */
const REPEATS: number = 1e-10;

/** Factor rows `from .. size - 1` of symmetric PSD `gram` into `lower`, marking dependent rows. */
function factorRange(
  gram: Float64Array,
  lower: Float64Array,
  repeats: Uint8Array,
  size: number,
  from: number,
): void {
  for (let row: number = from; row < size; ++row) {
    repeats[row] = 0;
    const rowOff: number = size * row;
    for (let column: number = 0; column <= row; ++column) {
      let left: number = gram[rowOff + column]!;
      const colOff: number = size * column;
      for (let inner: number = 0; inner < column; ++inner)
        left -= lower[rowOff + inner]! * lower[colOff + inner]!;
      if (column < row) {
        lower[rowOff + column] =
          repeats[column] === 0 ? left / lower[colOff + column]! : 0;
      } else if (left > REPEATS * gram[rowOff + row]!) {
        lower[rowOff + row] = Math.sqrt(left);
      } else {
        repeats[row] = 1;
        lower.fill(0, rowOff, rowOff + row + 1);
      }
    }
  }
}

/**
 * In-place rank-1 Cholesky update `L L^T <- L L^T + x x^T` starting at row/col `from`,
 * for rows where `x[row]` is non-zero only on independent rows (`repeats[row] === 0`).
 */
function rankOneCholeskyUpdate(
  lower: Float64Array,
  repeats: Uint8Array,
  size: number,
  from: number,
  x: Float64Array,
): void {
  for (let k: number = from; k < size; ++k) {
    const xk: number = x[k]!;
    if (xk === 0 || repeats[k] === 1) continue;
    const lkk: number = lower[size * k + k]!;
    const r: number = Math.sqrt(lkk * lkk + xk * xk);
    const c: number = r / lkk;
    const s: number = xk / lkk;
    lower[size * k + k] = r;
    for (let i: number = k + 1; i < size; ++i) {
      if (repeats[i] === 1) continue;
      const idx: number = size * i + k;
      const lik: number = (lower[idx]! + s * x[i]!) / c;
      lower[idx] = lik;
      x[i] = c * x[i]! - s * lik;
    }
  }
}

/** Part of the whole pull below which nothing presses. */
const PRESSES: number = 1e-6;
