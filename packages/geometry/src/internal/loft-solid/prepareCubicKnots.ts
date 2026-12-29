import type { ICubicKnotWeights } from "./ICubicKnotWeights";
import type { ICubicKnots } from "./ICubicKnots";

/**
 * Prepare the C2 cubic through values at increasing knots.
 *
 * Open ends are natural. A period closes the curve from the last knot to the
 * first. At a corner and at a turn the curves of both sides end on their own, so
 * each leaves it with its own tangent. At a corner they end natural, without bend.
 * At a turn each ends as a parabola, so a side that runs straight or bends evenly keeps on so.
 *
 * Factors the tridiagonal chains or cyclic tridiagonal ring once in O(n) so direct
 * channel solves run in O(n * stride) and each span evaluates in O(1) without
 * materializing an n×n bend matrix unless legacy weight tables are read.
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

  const isCorner: Uint8Array = new Uint8Array(n);
  for (let i: number = 0; i < corners.length; ++i) {
    const c: number = corners[i]!;
    if (c >= 0 && c < n) isCorner[c] = 1;
  }
  const isTurn: Uint8Array = new Uint8Array(n);
  let hasTurns: boolean = false;
  for (let i: number = 0; i < turns.length; ++i) {
    const t: number = turns[i]!;
    if (t >= 0 && t < n) {
      isTurn[t] = 1;
      hasTurns = true;
    }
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
  const sub: Float64Array = new Float64Array(n);
  const diag: Float64Array = new Float64Array(n);
  const sup: Float64Array = new Float64Array(n);
  const invBefore: Float64Array = new Float64Array(n);
  const invAfter: Float64Array = new Float64Array(n);

  // Chain factorization tables (`anchor >= 0`).
  let chainCount: number = 0;
  let chainStarts: Int32Array | null = null;
  let chainNodes: Int32Array | null = null;
  let chainL: Float64Array | null = null;
  let chainU: Float64Array | null = null;

  // Periodic 2-knot scalar (`anchor < 0 && n === 2`).
  let periodic2Coeff: number = 0;

  // Cyclic tridiagonal Sherman-Morrison tables (`anchor < 0 && n >= 3`).
  let cyclicL: Float64Array | null = null;
  let cyclicU: Float64Array | null = null;
  let cyclicZ: Float64Array | null = null;
  let cyclicVLast: number = 0;
  let cyclicDenom: number = 1;

  if (n >= 2) {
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
      chainStarts = new Int32Array(n + 1);
      chainNodes = new Int32Array(n);
      chainL = new Float64Array(n);
      chainU = new Float64Array(n);
      let write: number = 0;
      let pos: number = 0;
      while (pos < n) {
        const idx: number = (anchor + pos) % n;
        if (isFixed[idx] === 1) {
          ++pos;
          continue;
        }
        const startPos: number = write;
        chainStarts[chainCount] = startPos;
        while (pos < n && isFixed[(anchor + pos) % n] === 0) {
          chainNodes[write++] = (anchor + pos) % n;
          ++pos;
        }
        const m: number = write - startPos;
        ++chainCount;
        // O(m) Thomas factorization of this tridiagonal chain.
        chainU[startPos] = diag[chainNodes[startPos]!]!;
        ++ops;
        for (let k: number = 1; k < m; ++k) {
          const p: number = startPos + k;
          const r: number = chainNodes[p]!;
          const prevR: number = chainNodes[p - 1]!;
          const lk: number = sub[r]! / chainU[p - 1]!;
          chainL[p] = lk;
          chainU[p] = diag[r]! - lk * sup[prevR]!;
          ops += 2;
        }
      }
      chainStarts[chainCount] = write;
    } else if (n === 2) {
      const s0: number = invBefore[0]! + invAfter[0]!;
      const p0: number = diag[0]! / 2;
      periodic2Coeff = s0 / p0;
      ops += 2;
    } else {
      // Periodic unbroken ring (n >= 3): cyclic tridiagonal via Sherman-Morrison rank-1 update.
      // M = M' + u * v^T with gamma = -diag[0] < 0 so M' remains strictly diagonally dominant.
      const alpha: number = sup[n - 1]!;
      const beta: number = sub[0]!;
      const gamma: number = -diag[0]!;
      cyclicVLast = beta / gamma;
      cyclicL = new Float64Array(n);
      cyclicU = new Float64Array(n);
      cyclicU[0] = diag[0]! - gamma;
      ++ops;
      for (let i: number = 1; i < n; ++i) {
        const di: number = i === n - 1 ? diag[i]! - alpha * cyclicVLast : diag[i]!;
        const li: number = sub[i]! / cyclicU[i - 1]!;
        cyclicL[i] = li;
        cyclicU[i] = di - li * sup[i - 1]!;
        ops += 2;
      }
      // Solve M' * z = [gamma, 0, ..., 0, alpha]^T once.
      cyclicZ = new Float64Array(n);
      cyclicZ[0] = gamma;
      cyclicZ[n - 1] = alpha;
      for (let i: number = 1; i < n; ++i) {
        cyclicZ[i] = cyclicZ[i]! - cyclicL[i]! * cyclicZ[i - 1]!;
        ++ops;
      }
      cyclicZ[n - 1] = cyclicZ[n - 1]! / cyclicU[n - 1]!;
      ++ops;
      for (let i: number = n - 2; i >= 0; --i) {
        cyclicZ[i] = (cyclicZ[i]! - sup[i]! * cyclicZ[i + 1]!) / cyclicU[i]!;
        ++ops;
      }
      cyclicDenom = 1 + cyclicZ[0]! + cyclicVLast * cyclicZ[n - 1]!;
    }
  }
  observe?.(ops);

  const rhsScratch: Float64Array = new Float64Array(n);

  const solve = (
    values: Float64Array,
    stride: number,
  ): { readonly starts: Float64Array; readonly ends: Float64Array } => {
    const bends: Float64Array = new Float64Array(n * stride);
    if (n >= 2) {
      if (anchor >= 0) {
        const cStarts: Int32Array = chainStarts!;
        const cNodes: Int32Array = chainNodes!;
        const cL: Float64Array = chainL!;
        const cU: Float64Array = chainU!;
        for (let ch: number = 0; ch < stride; ++ch) {
          for (let ci: number = 0; ci < chainCount; ++ci) {
            const startPos: number = cStarts[ci]!;
            const endPos: number = cStarts[ci + 1]!;
            const m: number = endPos - startPos;
            for (let k: number = 0; k < m; ++k) {
              const p: number = startPos + k;
              const r: number = cNodes[p]!;
              const prev: number = wrap(r - 1);
              const next: number = wrap(r + 1);
              const vr: number = values[r * stride + ch]!;
              const rhs: number =
                invBefore[r]! * (values[prev * stride + ch]! - vr) +
                invAfter[r]! * (values[next * stride + ch]! - vr);
              rhsScratch[k] = k === 0 ? rhs : rhs - cL[p]! * rhsScratch[k - 1]!;
            }
            let cur: number = rhsScratch[m - 1]! / cU[endPos - 1]!;
            bends[cNodes[endPos - 1]! * stride + ch] = cur;
            for (let k: number = m - 2; k >= 0; --k) {
              const p: number = startPos + k;
              const r: number = cNodes[p]!;
              cur = (rhsScratch[k]! - sup[r]! * cur) / cU[p]!;
              bends[r * stride + ch] = cur;
            }
          }
        }
      } else if (n === 2) {
        for (let ch: number = 0; ch < stride; ++ch) {
          const v: number = periodic2Coeff * (values[stride + ch]! - values[ch]!);
          bends[ch] = v;
          bends[stride + ch] = -v;
        }
      } else {
        const cL: Float64Array = cyclicL!;
        const cU: Float64Array = cyclicU!;
        const cZ: Float64Array = cyclicZ!;
        for (let ch: number = 0; ch < stride; ++ch) {
          for (let i: number = 0; i < n; ++i) {
            const prev: number = i === 0 ? n - 1 : i - 1;
            const next: number = i === n - 1 ? 0 : i + 1;
            const vi: number = values[i * stride + ch]!;
            const rhs: number =
              invBefore[i]! * (values[prev * stride + ch]! - vi) +
              invAfter[i]! * (values[next * stride + ch]! - vi);
            rhsScratch[i] = i === 0 ? rhs : rhs - cL[i]! * rhsScratch[i - 1]!;
          }
          rhsScratch[n - 1] = rhsScratch[n - 1]! / cU[n - 1]!;
          for (let i: number = n - 2; i >= 0; --i) {
            rhsScratch[i] = (rhsScratch[i]! - sup[i]! * rhsScratch[i + 1]!) / cU[i]!;
          }
          const factor: number = (rhsScratch[0]! + cyclicVLast * rhsScratch[n - 1]!) / cyclicDenom;
          for (let i: number = 0; i < n; ++i) {
            bends[i * stride + ch] = rhsScratch[i]! - factor * cZ[i]!;
          }
        }
      }
    }
    if (!hasTurns) return { starts: bends, ends: bends };
    const startsOut: Float64Array = new Float64Array(bends);
    const endsOut: Float64Array = new Float64Array(bends);
    for (let i: number = 0; i < n; ++i) {
      if (isTurn[i] !== 1) continue;
      const nextOff: number = wrap(i + 1) * stride;
      const prevOff: number = wrap(i - 1) * stride;
      const dstOff: number = i * stride;
      for (let ch: number = 0; ch < stride; ++ch) {
        startsOut[dstOff + ch] = bends[nextOff + ch]!;
        endsOut[dstOff + ch] = bends[prevOff + ch]!;
      }
    }
    return { starts: startsOut, ends: endsOut };
  };

  const evaluate = (
    values: Float64Array,
    starts: Float64Array,
    ends: Float64Array,
    stride: number,
    places: readonly (readonly [interval: number, share: number])[],
    outValues: Float64Array,
    outSlopes?: Float64Array,
  ): void => {
    for (let p: number = 0; p < places.length; ++p) {
      const [i, b]: readonly [number, number] = places[p]!;
      const h: number = at(i + 1) - at(i);
      const a: number = 1 - b;
      const j: number = wrap(i + 1);
      const hh6: number = (h * h) / 6;
      const cStart: number = -(a * b * (1 + a)) * hh6;
      const cEnd: number = -(a * b * (1 + b)) * hh6;
      const iOff: number = i * stride;
      const jOff: number = j * stride;
      const pOff: number = p * stride;
      if (outSlopes !== undefined) {
        const invH: number = 1 / h;
        const h6: number = h / 6;
        const dStart: number = -((3 * a * a - 1) * h6);
        const dEnd: number = (3 * b * b - 1) * h6;
        for (let ch: number = 0; ch < stride; ++ch) {
          const yi: number = values[iOff + ch]!;
          const yj: number = values[jOff + ch]!;
          const ms: number = starts[iOff + ch]!;
          const me: number = ends[jOff + ch]!;
          outValues[pOff + ch] = a * yi + b * yj + cStart * ms + cEnd * me;
          outSlopes[pOff + ch] = (yj - yi) * invH + dStart * ms + dEnd * me;
        }
      } else {
        for (let ch: number = 0; ch < stride; ++ch) {
          outValues[pOff + ch] =
            a * values[iOff + ch]! +
            b * values[jOff + ch]! +
            cStart * starts[iOff + ch]! +
            cEnd * ends[jOff + ch]!;
        }
      }
    }
  };

  // Lazy materialization of dense n×n bend matrices only if legacy `.starts`/`.ends`/`.weigh` are read.
  let lazyBends: { readonly starts: readonly Float64Array[]; readonly ends: readonly Float64Array[] } | null = null;
  const ensureDenseBends = (): {
    readonly starts: readonly Float64Array[];
    readonly ends: readonly Float64Array[];
  } => {
    if (lazyBends !== null) return lazyBends;
    const bend: Float64Array[] = Array.from({ length: n }, () => new Float64Array(n));
    if (n >= 2) {
      if (anchor >= 0) {
        const cStarts: Int32Array = chainStarts!;
        const cNodes: Int32Array = chainNodes!;
        const cL: Float64Array = chainL!;
        const cU: Float64Array = chainU!;
        const colSeen: Int32Array = new Int32Array(n).fill(-1);
        const activeCols: Int32Array = new Int32Array(n);
        for (let ci: number = 0; ci < chainCount; ++ci) {
          const startPos: number = cStarts[ci]!;
          const endPos: number = cStarts[ci + 1]!;
          const m: number = endPos - startPos;
          let colCount: number = 0;
          const pushCol = (c: number): void => {
            if (colSeen[c] !== ci) {
              colSeen[c] = ci;
              activeCols[colCount++] = c;
            }
          };
          pushCol(wrap(cNodes[startPos]! - 1));
          for (let k: number = 0; k < m; ++k) pushCol(cNodes[startPos + k]!);
          pushCol(wrap(cNodes[endPos - 1]! + 1));
          for (let cj: number = 0; cj < colCount; ++cj) {
            const col: number = activeCols[cj]!;
            let firstNz: number = m;
            for (let k: number = 0; k < m; ++k) {
              const r: number = cNodes[startPos + k]!;
              let rhs: number = 0;
              if (wrap(r - 1) === col) rhs += invBefore[r]!;
              if (r === col) rhs -= invBefore[r]! + invAfter[r]!;
              if (wrap(r + 1) === col) rhs += invAfter[r]!;
              rhsScratch[k] = rhs;
              if (rhs !== 0 && firstNz === m) firstNz = k;
            }
            if (firstNz === m) continue;
            for (let k: number = Math.max(1, firstNz); k < m; ++k) {
              rhsScratch[k] = rhsScratch[k]! - cL[startPos + k]! * rhsScratch[k - 1]!;
            }
            let cur: number = rhsScratch[m - 1]! / cU[endPos - 1]!;
            bend[cNodes[endPos - 1]!]![col] = cur;
            for (let k: number = m - 2; k >= 0; --k) {
              const p: number = startPos + k;
              const r: number = cNodes[p]!;
              cur = (rhsScratch[k]! - sup[r]! * cur) / cU[p]!;
              bend[r]![col] = cur;
            }
          }
        }
      } else if (n === 2) {
        bend[0]![0] = -periodic2Coeff;
        bend[0]![1] = periodic2Coeff;
        bend[1]![0] = periodic2Coeff;
        bend[1]![1] = -periodic2Coeff;
      } else {
        const cL: Float64Array = cyclicL!;
        const cU: Float64Array = cyclicU!;
        const cZ: Float64Array = cyclicZ!;
        for (let col: number = 0; col < n; ++col) {
          const prevRow: number = wrap(col - 1);
          const nextRow: number = wrap(col + 1);
          rhsScratch.fill(0);
          rhsScratch[prevRow] = invAfter[prevRow]!;
          rhsScratch[col] = -(invBefore[col]! + invAfter[col]!);
          rhsScratch[nextRow] = invBefore[nextRow]!;
          for (let i: number = 1; i < n; ++i) {
            rhsScratch[i] = rhsScratch[i]! - cL[i]! * rhsScratch[i - 1]!;
          }
          rhsScratch[n - 1] = rhsScratch[n - 1]! / cU[n - 1]!;
          for (let i: number = n - 2; i >= 0; --i) {
            rhsScratch[i] = (rhsScratch[i]! - sup[i]! * rhsScratch[i + 1]!) / cU[i]!;
          }
          const factor: number = (rhsScratch[0]! + cyclicVLast * rhsScratch[n - 1]!) / cyclicDenom;
          for (let i: number = 0; i < n; ++i) {
            bend[i]![col] = rhsScratch[i]! - factor * cZ[i]!;
          }
        }
      }
    }
    const beside = (side: 1 | -1): readonly Float64Array[] =>
      !hasTurns
        ? bend
        : bend.map((own, i) => (isTurn[i] === 1 ? bend[wrap(i + side)]! : own));
    lazyBends = { starts: beside(1), ends: beside(-1) };
    return lazyBends;
  };

  const weigh = (
    places: readonly (readonly [number, number])[],
    derivatives = true,
  ): ICubicKnotWeights => {
    const { starts: denseStarts, ends: denseEnds } = ensureDenseBends();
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
        const left: number = denseStarts[i]![c]!;
        const right: number = denseEnds[j]![c]!;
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
  return {
    get starts() {
      return ensureDenseBends().starts;
    },
    get ends() {
      return ensureDenseBends().ends;
    },
    weigh,
    solve,
    evaluate,
  };
}
