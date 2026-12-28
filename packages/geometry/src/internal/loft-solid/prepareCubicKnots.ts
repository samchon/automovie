import type { ICubicKnotWeights } from "./ICubicKnotWeights";
import type { ICubicKnots } from "./ICubicKnots";

/**
 * Prepare the C2 cubic through values at increasing knots.
 *
 * Open ends are natural. A period closes the curve from the last knot to the
 * first. At a corner and at a turn the curves of both sides end on their own, so
 * each leaves it with its own tangent. At a corner they end natural, without bend.
 * At a turn each ends as a parabola, so a side that runs straight or bends evenly keeps on so.
 */
export function prepareCubicKnots(
  knots: readonly number[],
  period?: number,
  corners: readonly number[] = [],
  turns: readonly number[] = [],
  observe?: (ops: number) => void,
): ICubicKnots {
  const n: number = knots.length;
  const at = (i: number): number =>
    period === undefined
      ? knots[i]!
      : knots[((i % n) + n) % n]! + period * Math.floor(i / n);
  const wrap = (i: number): number => ((i % n) + n) % n;

  // Second derivatives at the knots as linear functions of the values.
  const bend: Float64Array[] = Array.from({ length: n }, () => new Float64Array(n));
  const isCorner: Uint8Array = new Uint8Array(n);
  for (let i: number = 0; i < corners.length; ++i) {
    const c: number = corners[i]!;
    if (c >= 0 && c < n) isCorner[c] = 1;
  }
  const isTurn: Uint8Array = new Uint8Array(n);
  for (let i: number = 0; i < turns.length; ++i) {
    const t: number = turns[i]!;
    if (t >= 0 && t < n) isTurn[t] = 1;
  }
  const isFixed: Uint8Array = new Uint8Array(n);
  let anchor: number = -1;
  for (let i: number = 0; i < n; ++i) {
    if (
      isCorner[i] === 1 ||
      isTurn[i] === 1 ||
      (period === undefined && (i === 0 || i === n - 1))
    ) {
      isFixed[i] = 1;
      if (anchor < 0) anchor = i;
    }
  }

  let ops: number = 0;
  if (n >= 2) {
    const sub: Float64Array = new Float64Array(n);
    const diag: Float64Array = new Float64Array(n);
    const sup: Float64Array = new Float64Array(n);
    const invBefore: Float64Array = new Float64Array(n);
    const invAfter: Float64Array = new Float64Array(n);
    for (let i: number = 0; i < n; ++i) {
      if (isFixed[i] === 1) continue;
      const before: number = at(i) - at(i - 1);
      const after: number = at(i + 1) - at(i);
      const prev: number = wrap(i - 1);
      const next: number = wrap(i + 1);
      const prevTurn: boolean = isTurn[prev] === 1;
      const nextTurn: boolean = isTurn[next] === 1;
      diag[i] = 2 * (before + after) + (prevTurn ? before : 0) + (nextTurn ? after : 0);
      sub[i] = prevTurn || isFixed[prev] === 1 ? 0 : before;
      sup[i] = nextTurn || isFixed[next] === 1 ? 0 : after;
      invBefore[i] = 6 / before;
      invAfter[i] = 6 / after;
    }

    if (anchor >= 0) {
      // Every fixed row decouples the system into independent strictly diagonally dominant tridiagonal chains.
      const l: Float64Array = new Float64Array(n);
      const u: Float64Array = new Float64Array(n);
      const y: Float64Array = new Float64Array(n);
      const run: Int32Array = new Int32Array(n);
      const colSeen: Int32Array = new Int32Array(n).fill(-1);
      const activeCols: Int32Array = new Int32Array(n);
      let runId: number = 0;
      let pos: number = 0;
      while (pos < n) {
        const idx: number = (anchor + pos) % n;
        if (isFixed[idx] === 1) {
          ++pos;
          continue;
        }
        let m: number = 0;
        while (pos < n && isFixed[(anchor + pos) % n] === 0) {
          run[m++] = (anchor + pos) % n;
          ++pos;
        }
        ++runId;
        // O(m) Thomas factorization of this tridiagonal chain.
        u[0] = diag[run[0]!]!;
        ++ops;
        for (let k: number = 1; k < m; ++k) {
          const r: number = run[k]!;
          const lk: number = sub[r]! / u[k - 1]!;
          l[k] = lk;
          u[k] = diag[r]! - lk * sup[run[k - 1]!]!;
          ops += 2;
        }
        // Only columns adjacent to or inside the chain have nonzero RHS entries.
        let colCount: number = 0;
        const pushCol = (c: number): void => {
          if (colSeen[c] !== runId) {
            colSeen[c] = runId;
            activeCols[colCount++] = c;
          }
        };
        pushCol(wrap(run[0]! - 1));
        for (let k: number = 0; k < m; ++k) pushCol(run[k]!);
        pushCol(wrap(run[m - 1]! + 1));

        for (let ci: number = 0; ci < colCount; ++ci) {
          const col: number = activeCols[ci]!;
          let firstNz: number = m;
          for (let k: number = 0; k < m; ++k) {
            const r: number = run[k]!;
            let rhs: number = 0;
            if (wrap(r - 1) === col) rhs += invBefore[r]!;
            if (r === col) rhs -= invBefore[r]! + invAfter[r]!;
            if (wrap(r + 1) === col) rhs += invAfter[r]!;
            y[k] = rhs;
            if (rhs !== 0 && firstNz === m) firstNz = k;
          }
          if (firstNz === m) continue;
          for (let k: number = Math.max(1, firstNz); k < m; ++k) {
            y[k] = y[k]! - l[k]! * y[k - 1]!;
            ++ops;
          }
          let cur: number = y[m - 1]! / u[m - 1]!;
          bend[run[m - 1]!]![col] = cur;
          ++ops;
          for (let k: number = m - 2; k >= 0; --k) {
            cur = (y[k]! - sup[run[k]!]! * cur) / u[k]!;
            bend[run[k]!]![col] = cur;
            ++ops;
          }
        }
      }
    } else if (n === 2) {
      // Periodic 2-knot system: [[2P, P], [P, 2P]] with symmetric +/- (6/before + 6/after) RHS.
      const s0: number = invBefore[0]! + invAfter[0]!;
      const p0: number = diag[0]! / 2;
      const v0: number = s0 / p0;
      bend[0]![0] = -v0;
      bend[0]![1] = v0;
      bend[1]![0] = v0;
      bend[1]![1] = -v0;
      ops += 4;
    } else {
      // Periodic unbroken ring (n >= 3): cyclic tridiagonal via Sherman-Morrison rank-1 update.
      // M = M' + u * v^T with gamma = -diag[0] < 0 so M' remains strictly diagonally dominant.
      const alpha: number = sup[n - 1]!;
      const beta: number = sub[0]!;
      const gamma: number = -diag[0]!;
      const vLast: number = beta / gamma;
      const l: Float64Array = new Float64Array(n);
      const u: Float64Array = new Float64Array(n);
      u[0] = diag[0]! - gamma;
      ++ops;
      for (let i: number = 1; i < n; ++i) {
        const di: number = i === n - 1 ? diag[i]! - alpha * vLast : diag[i]!;
        const li: number = sub[i]! / u[i - 1]!;
        l[i] = li;
        u[i] = di - li * sup[i - 1]!;
        ops += 2;
      }
      // Solve M' * z = [gamma, 0, ..., 0, alpha]^T once.
      const z: Float64Array = new Float64Array(n);
      z[0] = gamma;
      z[n - 1] = alpha;
      for (let i: number = 1; i < n; ++i) {
        z[i] = z[i]! - l[i]! * z[i - 1]!;
        ++ops;
      }
      z[n - 1] = z[n - 1]! / u[n - 1]!;
      ++ops;
      for (let i: number = n - 2; i >= 0; --i) {
        z[i] = (z[i]! - sup[i]! * z[i + 1]!) / u[i]!;
        ++ops;
      }
      const denom: number = 1 + z[0]! + vLast * z[n - 1]!;
      const y: Float64Array = new Float64Array(n);
      for (let col: number = 0; col < n; ++col) {
        const prevRow: number = wrap(col - 1);
        const nextRow: number = wrap(col + 1);
        y.fill(0);
        y[prevRow] = invAfter[prevRow]!;
        y[col] = -(invBefore[col]! + invAfter[col]!);
        y[nextRow] = invBefore[nextRow]!;
        for (let i: number = 1; i < n; ++i) {
          y[i] = y[i]! - l[i]! * y[i - 1]!;
          ++ops;
        }
        y[n - 1] = y[n - 1]! / u[n - 1]!;
        ++ops;
        for (let i: number = n - 2; i >= 0; --i) {
          y[i] = (y[i]! - sup[i]! * y[i + 1]!) / u[i]!;
          ++ops;
        }
        const factor: number = (y[0]! + vLast * y[n - 1]!) / denom;
        for (let i: number = 0; i < n; ++i) {
          bend[i]![col] = y[i]! - factor * z[i]!;
        }
      }
    }
  }
  observe?.(ops);

  const beside = (side: 1 | -1): readonly Float64Array[] =>
    turns.length === 0
      ? bend
      : bend.map((own, i) => (isTurn[i] === 1 ? bend[wrap(i + side)]! : own));
  const starts: readonly Float64Array[] = beside(1);
  const ends: readonly Float64Array[] = beside(-1);
  const weigh = (
    places: readonly (readonly [number, number])[],
    derivatives = true,
  ): ICubicKnotWeights => {
    const value: Float64Array[] = [];
    const slope: Float64Array[] = [];
    for (const [i, b] of places) {
      const h: number = at(i + 1) - at(i);
      const a: number = 1 - b;
      const j: number = wrap(i + 1);
      const v: Float64Array = new Float64Array(n);
      const d: Float64Array | null = derivatives ? new Float64Array(n) : null;
      v[i]! += a;
      v[j]! += b;
      if (d) {
        d[i]! -= 1 / h;
        d[j]! += 1 / h;
      }
      for (let c = 0; c < n; ++c) {
        const left: number = starts[i]![c]!;
        const right: number = ends[j]![c]!;
        v[c]! -= a * b * ((1 + a) * left + (1 + b) * right) * h * h / 6;
        if (d)
          d[c]! += ((3 * b * b -
          1) * right -
          (3 * a * a -
          1) * left) * h / 6;
      }
      value.push(v);
      if (d) slope.push(d);
    }
    return { value, slope };
  };
  return { starts, ends, weigh };
}
