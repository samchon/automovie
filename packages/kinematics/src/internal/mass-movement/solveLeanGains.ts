import { AutoMovieGeometryMath } from "@automovie/geometry";

/**
 * Compute the linear gain matrix of moving pressure nodes on wished mass targets.
 *
 * Precomputes the per-piece hyperbolic/exponential flow coefficients once for the
 * shared piece partition and reuses the scalar backward recurrence across every
 * Picard round and node batch sharing the same active window, avoiding repeated
 * Taylor loops and short-lived object allocations inside `aimLoads`.
 */
export function solveLeanGains(
  props: solveLeanGains.IProps & { readonly sparse: true },
): readonly ReadonlyMap<number, number>[];
export function solveLeanGains(props: solveLeanGains.IProps): readonly number[][];
export function solveLeanGains(
  props: solveLeanGains.IProps & { readonly sparse?: true },
): readonly ReadonlyMap<number, number>[] | readonly number[][] {
  const {
    intervals,
    moving,
    wished,
    since,
    over,
    pace,
    near,
    close,
    closes,
    felt: feltSpan,
    again,
    faint,
  } = props;
  const pieceCount: number = intervals.length;
  const nodeCount: number = moving.length;
  const wishCount: number = wished.length;
  const gains = Array.from({ length: wishCount }, () => new Map<number, number>());
  function result(): readonly ReadonlyMap<number, number>[] | readonly number[][] {
    if (props.sparse) return gains;
    return gains.map((row) => {
      const values = new Array<number>(nodeCount).fill(0);
      for (const [node, gain] of row) values[node] = gain;
      return values;
    });
  }
  if (!nodeCount || !wishCount || !pieceCount) return result();

  const seconds = new Float64Array(pieceCount);
  const speed = new Float64Array(pieceCount);
  const kept = new Float64Array(pieceCount);
  const hasLoad = new Uint8Array(pieceCount);
  const isShort = new Uint8Array(pieceCount);
  const hasLift = new Uint8Array(pieceCount);
  const ch0 = new Float64Array(pieceCount);
  const ch1 = new Float64Array(pieceCount);
  const ch2 = new Float64Array(pieceCount);

  // Keep the order of operations of solveMassLean, including the division after
  // carryBack and the final addition of the start in readShort. Even a change
  // in the last bit can choose another pressure correction on the next pass.
  // Full-piece and half-piece short-flow coefficients.
  const sRise = new Float64Array(pieceCount);
  const sSpan = new Float64Array(pieceCount);
  const sGain = new Float64Array(pieceCount);
  const sP0 = new Float64Array(pieceCount);
  const sP1 = new Float64Array(pieceCount);
  const sP2 = new Float64Array(pieceCount);
  const sR0 = new Float64Array(pieceCount);
  const sR1 = new Float64Array(pieceCount);
  const sR2 = new Float64Array(pieceCount);
  const hRise = new Float64Array(pieceCount);
  const hSpan = new Float64Array(pieceCount);
  const hP0 = new Float64Array(pieceCount);
  const hP1 = new Float64Array(pieceCount);
  const hP2 = new Float64Array(pieceCount);

  // Long-piece exponential constants.
  const fades = new Float64Array(pieceCount);
  const halfDown = new Float64Array(pieceCount);
  const invW2 = new Float64Array(pieceCount);
  const preparedPiece = new Uint8Array(pieceCount);

  const ensurePiece = (i: number): void => {
    if (preparedPiece[i]) return;
    preparedPiece[i] = 1;
    const item = intervals[i]!;
    const t: number = item.seconds;
    const w: number = item.speed;
    seconds[i] = t;
    speed[i] = w;
    kept[i] = item.kept;
    if (item.hasLoad) {
      hasLoad[i] = 1;
      const changes = item.changes;
      if (changes !== undefined) {
        hasLift[i] = 1;
        ch0[i] = changes[0]!;
        ch1[i] = changes[1]!;
        ch2[i] = changes[2]!;
      }
      if (w * t <= 1) {
        isShort[i] = 1;
        const full = shortFlowCoefficients(w, t);
        sRise[i] = full.rise;
        sSpan[i] = full.span;
        sGain[i] = full.gain;
        sP0[i] = full.p0;
        sP1[i] = full.p1;
        sP2[i] = full.p2;
        sR0[i] = full.r0;
        sR1[i] = full.r1;
        sR2[i] = full.r2;
        if (changes !== undefined) {
          const half = shortFlowCoefficients(w, t * 0.5);
          hRise[i] = half.rise;
          hSpan[i] = half.span;
          hP0[i] = half.p0;
          hP1[i] = half.p1;
          hP2[i] = half.p2;
        }
      } else {
        fades[i] = AutoMovieGeometryMath.exp(-w * t);
        invW2[i] = 2 / (w * w);
        if (changes !== undefined) halfDown[i] = AutoMovieGeometryMath.exp(-w * t * 0.5);
      }
    }
  };

  // Precompute each wished target's piece index (lazy evaluation coefficients populated on first hit).
  const times = wished.map(({ second }) => second);
  const order = times.map((_, row) => row).sort((a, b) =>
    (times[a] ?? since) - (times[b] ?? since),
  );
  const wishPiece = new Int32Array(wishCount);
  const wishU = new Float64Array(wishCount);
  const wishPrepared = new Uint8Array(wishCount);
  const wRise = new Float64Array(wishCount);
  const wSpan = new Float64Array(wishCount);
  const wP0 = new Float64Array(wishCount);
  const wP1 = new Float64Array(wishCount);
  const wP2 = new Float64Array(wishCount);
  const wDown = new Float64Array(wishCount);
  const wUp = new Float64Array(wishCount);
  for (let r = 0; r < wishCount; ++r) {
    const second: number | null = times[r]!;
    if (second === null) {
      wishPiece[r] = -1;
      continue;
    }
    let lo = 0;
    let hi = pieceCount;
    while (lo + 1 < hi) {
      const mid = (lo + hi) >>> 1;
      if (intervals[mid]!.begin < second) lo = mid;
      else hi = mid;
    }
    wishPiece[r] = lo;
    wishU[r] = second - intervals[lo]!.begin;
  }
  const ensureWish = (r: number): void => {
    if (wishPrepared[r]) return;
    wishPrepared[r] = 1;
    const lo = wishPiece[r]!;
    if (lo < 0) return;
    ensurePiece(lo);
    const u = wishU[r]!;
    if (u > 0 && hasLoad[lo]) {
      if (isShort[lo]) {
        if (u === seconds[lo]) {
          wRise[r] = sRise[lo]!;
          wSpan[r] = sSpan[lo]!;
          wP0[r] = sP0[lo]!;
          wP1[r] = sP1[lo]!;
          wP2[r] = sP2[lo]!;
        } else {
          const flow = shortFlowCoefficients(speed[lo]!, u);
          wRise[r] = flow.rise;
          wSpan[r] = flow.span;
          wP0[r] = flow.p0;
          wP1[r] = flow.p1;
          wP2[r] = flow.p2;
        }
      } else {
        wDown[r] = AutoMovieGeometryMath.exp(-speed[lo]! * u);
        wUp[r] = AutoMovieGeometryMath.exp(speed[lo]! * (u - seconds[lo]!));
      }
    }
  };

  // Scalar backward-sweep cache for the current [lower, upper) window.
  const invA = new Float64Array(pieceCount);
  const condB = new Float64Array(pieceCount);
  const longA = new Float64Array(pieceCount);
  const longB = new Float64Array(pieceCount);
  const longNextA = new Float64Array(pieceCount);
  const longBehindB = new Float64Array(pieceCount);
  const longFadesDiff = new Float64Array(pieceCount);
  const longInvDenom = new Float64Array(pieceCount);
  let cachedUpper = -1;

  // Reusable 3-column scratch buffers (zero allocations across batches and Picard rounds).
  const baseL0x = new Float64Array(pieceCount);
  const baseL0y = new Float64Array(pieceCount);
  const baseL0z = new Float64Array(pieceCount);
  const baseL1x = new Float64Array(pieceCount);
  const baseL1y = new Float64Array(pieceCount);
  const baseL1z = new Float64Array(pieceCount);
  const l0x = new Float64Array(pieceCount);
  const l0y = new Float64Array(pieceCount);
  const l0z = new Float64Array(pieceCount);
  const l1x = new Float64Array(pieceCount);
  const l1y = new Float64Array(pieceCount);
  const l1z = new Float64Array(pieceCount);
  const l2x = new Float64Array(pieceCount);
  const l2y = new Float64Array(pieceCount);
  const l2z = new Float64Array(pieceCount);
  const dxArr = new Float64Array(pieceCount);
  const dyArr = new Float64Array(pieceCount);
  const dzArr = new Float64Array(pieceCount);
  const r0x = new Float64Array(pieceCount);
  const r0y = new Float64Array(pieceCount);
  const r0z = new Float64Array(pieceCount);
  const fdx = new Float64Array(pieceCount);
  const fdy = new Float64Array(pieceCount);
  const fdz = new Float64Array(pieceCount);
  const grx = new Float64Array(pieceCount);
  const gry = new Float64Array(pieceCount);
  const grz = new Float64Array(pieceCount);

  let p0x = new Float64Array(pieceCount);
  let p0y = new Float64Array(pieceCount);
  let p0z = new Float64Array(pieceCount);
  let pmx = new Float64Array(pieceCount);
  let pmy = new Float64Array(pieceCount);
  let pmz = new Float64Array(pieceCount);
  let p1x = new Float64Array(pieceCount);
  let p1y = new Float64Array(pieceCount);
  let p1z = new Float64Array(pieceCount);

  let prevP0x = new Float64Array(pieceCount);
  let prevP0y = new Float64Array(pieceCount);
  let prevP0z = new Float64Array(pieceCount);
  let prevPmx = new Float64Array(pieceCount);
  let prevPmy = new Float64Array(pieceCount);
  let prevPmz = new Float64Array(pieceCount);
  let prevP1x = new Float64Array(pieceCount);
  let prevP1y = new Float64Array(pieceCount);
  let prevP1z = new Float64Array(pieceCount);

  const close4: number = close / 4;

  const solvePass = (
    lower: number,
    upper: number,
    termX: number,
    termY: number,
    termZ: number,
    lastLoad: number,
    forwardEnd: number,
  ): void => {
    // Backward sweep for (dx, dy, dz).
    let dx = termX;
    let dy = termY;
    let dz = termZ;
    // The unforced suffix has zero backward response at a zero terminal.
    // A long piece can also read the response one entry past its end.
    const end = termX || termY || termZ ? upper : lastLoad + 1;
    if (end < upper) {
      const after = Math.min(upper, forwardEnd + 1);
      dxArr.fill(0, end, after);
      dyArr.fill(0, end, after);
      dzArr.fill(0, end, after);
    }
    let aStep = end < upper ? kept[end]! : 1;
    let bStep = end < upper ? condB[end]! : 1 / speed[upper - 1]!;
    for (let i = end - 1; i >= lower; --i) {
      const inv = invA[i]!;
      if (isShort[i]) {
        const a0x = l0x[i]!;
        const a0y = l0y[i]!;
        const a0z = l0z[i]!;
        const a1x = l1x[i]!;
        const a1y = l1y[i]!;
        const a1z = l1z[i]!;
        const a2x = l2x[i]!;
        const a2y = l2y[i]!;
        const a2z = l2z[i]!;
        const p0c = sP0[i]!;
        const p1c = sP1[i]!;
        const p2c = sP2[i]!;
        const r0c = sR0[i]!;
        const r1c = sR1[i]!;
        const r2c = sR2[i]!;
        dx = (dx - aStep * (p0c * a0x + p1c * a1x + p2c * a2x) - bStep * (r0c * a0x + r1c * a1x + r2c * a2x)) * inv;
        dy = (dy - aStep * (p0c * a0y + p1c * a1y + p2c * a2y) - bStep * (r0c * a0y + r1c * a1y + r2c * a2y)) * inv;
        dz = (dz - aStep * (p0c * a0z + p1c * a1z + p2c * a2z) - bStep * (r0c * a0z + r1c * a1z + r2c * a2z)) * inv;
      } else if (hasLoad[i]) {
        const t = seconds[i]!;
        const iw2 = invW2[i]!;
        const t2iw2 = t * t + iw2;
        const twoT = 2 * t;
        const twice = 2 * fades[i]!;
        const a = longA[i]!;
        const b = longB[i]!;
        const a0x = l0x[i]!;
        const a0y = l0y[i]!;
        const a0z = l0z[i]!;
        const a1x = l1x[i]!;
        const a1y = l1y[i]!;
        const a1z = l1z[i]!;
        const a2x = l2x[i]!;
        const a2y = l2y[i]!;
        const a2z = l2z[i]!;
        const leftX = dx - aStep * (a0x + a1x * t + a2x * t2iw2) - bStep * (a1x + a2x * twoT);
        const leftY = dy - aStep * (a0y + a1y * t + a2y * t2iw2) - bStep * (a1y + a2y * twoT);
        const leftZ = dz - aStep * (a0z + a1z * t + a2z * t2iw2) - bStep * (a1z + a2z * twoT);
        dx = (leftX * twice + a * (a0x + a2x * iw2) + b * a1x) * inv;
        dy = (leftY * twice + a * (a0y + a2y * iw2) + b * a1y) * inv;
        dz = (leftZ * twice + a * (a0z + a2z * iw2) + b * a1z) * inv;
      } else {
        dx *= inv;
        dy *= inv;
        dz *= inv;
      }
      dxArr[i] = dx;
      dyArr[i] = dy;
      dzArr[i] = dz;
      aStep = kept[i]!;
      bStep = condB[i]!;
    }

    // Forward sweep for place at u = 0, u = T/2 (where lifted), and u = T.
    let atX = 0;
    let atY = 0;
    let atZ = 0;
    for (let i = lower; i < forwardEnd; ++i) {
      if (i > lower) {
        const k = kept[i]!;
        atX *= k;
        atY *= k;
        atZ *= k;
      }
      p0x[i] = atX;
      p0y[i] = atY;
      p0z[i] = atZ;
      if (isShort[i]) {
        const invB = 1 / condB[i]!;
        const rx = (dxArr[i]! - atX) * invB;
        const ry = (dyArr[i]! - atY) * invB;
        const rz = (dzArr[i]! - atZ) * invB;
        r0x[i] = rx;
        r0y[i] = ry;
        r0z[i] = rz;
        const a0x = l0x[i]!;
        const a0y = l0y[i]!;
        const a0z = l0z[i]!;
        const a1x = l1x[i]!;
        const a1y = l1y[i]!;
        const a1z = l1z[i]!;
        const a2x = l2x[i]!;
        const a2y = l2y[i]!;
        const a2z = l2z[i]!;
        const rise = sRise[i]!;
        const span = sSpan[i]!;
        const p0c = sP0[i]!;
        const p1c = sP1[i]!;
        const p2c = sP2[i]!;
        const endX = atX + ((p0c * a0x + p1c * a1x + p2c * a2x) + atX * rise + rx * span);
        const endY = atY + ((p0c * a0y + p1c * a1y + p2c * a2y) + atY * rise + ry * span);
        const endZ = atZ + ((p0c * a0z + p1c * a1z + p2c * a2z) + atZ * rise + rz * span);
        p1x[i] = endX;
        p1y[i] = endY;
        p1z[i] = endZ;
        if (hasLift[i]) {
          const hr = hRise[i]!;
          const hs = hSpan[i]!;
          const hp0 = hP0[i]!;
          const hp1 = hP1[i]!;
          const hp2 = hP2[i]!;
          pmx[i] = atX + ((hp0 * a0x + hp1 * a1x + hp2 * a2x) + atX * hr + rx * hs);
          pmy[i] = atY + ((hp0 * a0y + hp1 * a1y + hp2 * a2y) + atY * hr + ry * hs);
          pmz[i] = atZ + ((hp0 * a0z + hp1 * a1z + hp2 * a2z) + atZ * hr + rz * hs);
        }
        atX = endX;
        atY = endY;
        atZ = endZ;
      } else if (hasLoad[i]) {
        const t = seconds[i]!;
        const w = speed[i]!;
        const f = fades[i]!;
        const iw2 = invW2[i]!;
        const t2iw2 = t * t + iw2;
        const twoT = 2 * t;
        const a0x = l0x[i]!;
        const a0y = l0y[i]!;
        const a0z = l0z[i]!;
        const a1x = l1x[i]!;
        const a1y = l1y[i]!;
        const a1z = l1z[i]!;
        const a2x = l2x[i]!;
        const a2y = l2y[i]!;
        const a2z = l2z[i]!;
        const outX = atX - (a0x + a2x * iw2);
        const outY = atY - (a0y + a2y * iw2);
        const outZ = atZ - (a0z + a2z * iw2);
        const endPX = a0x + a1x * t + a2x * t2iw2;
        const endPY = a0y + a1y * t + a2y * t2iw2;
        const endPZ = a0z + a1z * t + a2z * t2iw2;
        const nextDX = i + 1 < upper ? dxArr[i + 1]! : termX;
        const nextDY = i + 1 < upper ? dyArr[i + 1]! : termY;
        const nextDZ = i + 1 < upper ? dzArr[i + 1]! : termZ;
        const na = longNextA[i]!;
        const bb = longBehindB[i]!;
        const fd = longFadesDiff[i]!;
        const id = longInvDenom[i]!;
        const gx = (nextDX - na * endPX - bb * (a1x + a2x * twoT) - fd * outX) * id;
        const gy = (nextDY - na * endPY - bb * (a1y + a2y * twoT) - fd * outY) * id;
        const gz = (nextDZ - na * endPZ - bb * (a1z + a2z * twoT) - fd * outZ) * id;
        const fx = outX - f * gx;
        const fy = outY - f * gy;
        const fz = outZ - f * gz;
        fdx[i] = fx;
        p0x[i] = a0x + a2x * iw2 + fx + gx * f;
        fdy[i] = fy;
        p0y[i] = a0y + a2y * iw2 + fy + gy * f;
        fdz[i] = fz;
        p0z[i] = a0z + a2z * iw2 + fz + gz * f;
        grx[i] = gx;
        gry[i] = gy;
        grz[i] = gz;
        if (i === lower) {
          r0x[i] = a1x - fx * w + gx * (w * f);
          r0y[i] = a1y - fy * w + gy * (w * f);
          r0z[i] = a1z - fz * w + gz * (w * f);
        }
        const endX = endPX + fx * f + gx;
        const endY = endPY + fy * f + gy;
        const endZ = endPZ + fz * f + gz;
        p1x[i] = endX;
        p1y[i] = endY;
        p1z[i] = endZ;
        if (hasLift[i]) {
          const ht = t * 0.5;
          const ht2iw2 = ht * ht + iw2;
          const hd = halfDown[i]!;
          pmx[i] = a0x + a1x * ht + a2x * ht2iw2 + fx * hd + gx * hd;
          pmy[i] = a0y + a1y * ht + a2y * ht2iw2 + fy * hd + gy * hd;
          pmz[i] = a0z + a1z * ht + a2z * ht2iw2 + fz * hd + gz * hd;
        }
        atX = endX;
        atY = endY;
        atZ = endZ;
      } else {
        const invB = 1 / condB[i]!;
        const rx = (dxArr[i]! - atX) * invB;
        const ry = (dyArr[i]! - atY) * invB;
        const rz = (dzArr[i]! - atZ) * invB;
        r0x[i] = rx;
        r0y[i] = ry;
        r0z[i] = rz;
        const t = seconds[i]!;
        const endX = atX + rx * t;
        const endY = atY + ry * t;
        const endZ = atZ + rz * t;
        p1x[i] = endX;
        p1y[i] = endY;
        p1z[i] = endZ;
        atX = endX;
        atY = endY;
        atZ = endZ;
      }
    }
  };

  let lower = 0;
  let upper = 0;
  let firstWish = 0;
  let afterWish = 0;
  for (let node = 0; node < nodeCount; node += 3) {
    const batch = Math.min(3, nodeCount - node);
    const farthest: number = moving[node + batch - 1]!.phase;
    while (lower < pieceCount && intervals[lower]!.to < moving[node]!.phase - feltSpan)
      ++lower;
    while (upper < pieceCount && intervals[upper]!.from <= farthest + feltSpan)
      ++upper;

    // Each triple shares the whole window, including spans straddling its edges.
    // Only a batch with no target in that exact window has no gain work.
    if (lower >= upper) continue;
    const begins = intervals[lower]!.begin;
    const lastItem = intervals[upper - 1]!;
    const ends = intervals[upper]?.begin ?? over;
    // Both window ends advance. Only rows inside the window can have nonzero
    // gains, including velocity rows at the run's first second.
    while (firstWish < wishCount && (times[order[firstWish]!] ?? since) < begins)
      ++firstWish;
    afterWish = Math.max(afterWish, firstWish);
    while (afterWish < wishCount && (times[order[afterWish]!] ?? since) <= ends + near)
      ++afterWish;
    if (firstWish === afterWish) continue;
    let forwardEnd = lower + 1;
    for (let w = firstWish; w < afterWish; ++w)
      forwardEnd = Math.max(forwardEnd, Math.min(upper, wishPiece[order[w]!]! + 1));
    // Lower advances monotonically. For a fixed upper boundary the previous
    // factorization already covers this suffix.
    if (upper !== cachedUpper) {
      for (let i = lower; i < upper; ++i) ensurePiece(i);
      cachedUpper = upper;
      let a = 1;
      let b = 1 / speed[upper - 1]!;
      for (let i = upper - 1; i >= lower; --i) {
        let aNew: number;
        let bNew: number;
        if (isShort[i]) {
          aNew = a + (a * sRise[i]! + b * sGain[i]!);
          bNew = b + (b * sRise[i]! + a * sSpan[i]!);
        } else if (hasLoad[i]) {
          const w = speed[i]!;
          const f = fades[i]!;
          const sq = f * f;
          aNew = a * (1 + sq) + b * w * (1 - sq);
          bNew = (a * (1 - sq)) / w + b * (1 + sq);
          const sum = a + b * w;
          const diff = a - b * w;
          longA[i] = aNew;
          longB[i] = bNew;
          longNextA[i] = a;
          longBehindB[i] = b;
          longFadesDiff[i] = f * diff;
          longInvDenom[i] = 1 / (sum - sq * diff);
        } else {
          aNew = a;
          bNew = b + a * seconds[i]!;
        }
        const inv = 1 / aNew;
        invA[i] = inv;
        condB[i] = bNew / aNew;
        a = kept[i]!;
        b = condB[i]!;
      }
    }

    let varies = false;
    let lastLoad = lower - 1;
    for (let i = lower; i < upper; ++i) {
      if (!hasLoad[i]) continue;
      if (hasLift[i]) varies = true;
      const item = intervals[i]!;
      const n0 = item.node0;
      const n1 = item.node1;
      if ((n0 >= node && n0 < node + batch) || (n1 >= node && n1 < node + batch))
        lastLoad = i;
      const invSpan = 1 / item.spanSeconds;
      const dt = item.begin - item.spanBegin;
      const u0x = n0 === node ? 1 : 0;
      const u0y = n0 === node + 1 ? 1 : 0;
      const u0z = n0 === node + 2 ? 1 : 0;
      const rX = ((n1 === node ? 1 : 0) - u0x) * invSpan;
      const rY = ((n1 === node + 1 ? 1 : 0) - u0y) * invSpan;
      const rZ = ((n1 === node + 2 ? 1 : 0) - u0z) * invSpan;
      const pX = u0x + rX * dt;
      const pY = u0y + rY * dt;
      const pZ = u0z + rZ * dt;
      l0x[i] = pX;
      baseL0x[i] = pX;
      l0y[i] = pY;
      baseL0y[i] = pY;
      l0z[i] = pZ;
      baseL0z[i] = pZ;
      l1x[i] = rX;
      baseL1x[i] = rX;
      l1y[i] = rY;
      baseL1y[i] = rY;
      l1z[i] = rZ;
      baseL1z[i] = rZ;
      l2x[i] = 0;
      l2y[i] = 0;
      l2z[i] = 0;
    }

    const endNode = closes && ends >= over - near ? lastItem.node1 : -1;
    const termX = endNode === node ? 1 : 0;
    const termY = endNode === node + 1 ? 1 : 0;
    const termZ = endNode === node + 2 ? 1 : 0;
    solvePass(lower, upper, termX, termY, termZ, lastLoad, varies ? upper : forwardEnd);

    for (let round = 0; varies && round < again; ++round) {
      let tmp = prevP0x; prevP0x = p0x; p0x = tmp;
      tmp = prevP0y; prevP0y = p0y; p0y = tmp;
      tmp = prevP0z; prevP0z = p0z; p0z = tmp;
      tmp = prevPmx; prevPmx = pmx; pmx = tmp;
      tmp = prevPmy; prevPmy = pmy; pmy = tmp;
      tmp = prevPmz; prevPmz = pmz; pmz = tmp;
      tmp = prevP1x; prevP1x = p1x; p1x = tmp;
      tmp = prevP1y; prevP1y = p1y; p1y = tmp;
      tmp = prevP1z; prevP1z = p1z; p1z = tmp;

      for (let i = lower; i < upper; ++i) {
        if (!hasLift[i]) continue;
        const t = seconds[i]!;
        const invT = 1 / t;
        const twoInvT2 = 2 / (t * t);
        const ht = t * 0.5;
        const c0 = ch0[i]!;
        const c1 = ch1[i]!;
        const c2 = ch2[i]!;

        const b0x = baseL0x[i]!;
        const b1x = baseL1x[i]!;
        const oneX = (b0x - prevP0x[i]!) * c0;
        const midX = (b0x + b1x * ht - prevPmx[i]!) * c1;
        const othX = (b0x + b1x * t - prevP1x[i]!) * c2;
        const bendX = oneX + othX - 2 * midX;
        l0x[i] = b0x + oneX;
        l1x[i] = b1x + (othX - oneX - 2 * bendX) * invT;
        l2x[i] = bendX * twoInvT2;

        const b0y = baseL0y[i]!;
        const b1y = baseL1y[i]!;
        const oneY = (b0y - prevP0y[i]!) * c0;
        const midY = (b0y + b1y * ht - prevPmy[i]!) * c1;
        const othY = (b0y + b1y * t - prevP1y[i]!) * c2;
        const bendY = oneY + othY - 2 * midY;
        l0y[i] = b0y + oneY;
        l1y[i] = b1y + (othY - oneY - 2 * bendY) * invT;
        l2y[i] = bendY * twoInvT2;

        const b0z = baseL0z[i]!;
        const b1z = baseL1z[i]!;
        const oneZ = (b0z - prevP0z[i]!) * c0;
        const midZ = (b0z + b1z * ht - prevPmz[i]!) * c1;
        const othZ = (b0z + b1z * t - prevP1z[i]!) * c2;
        const bendZ = oneZ + othZ - 2 * midZ;
        l0z[i] = b0z + oneZ;
        l1z[i] = b1z + (othZ - oneZ - 2 * bendZ) * invT;
        l2z[i] = bendZ * twoInvT2;
      }

      solvePass(lower, upper, termX, termY, termZ, upper - 1, upper);

      let settled = true;
      for (let i = lower; i < upper; ++i) {
        if (!hasLift[i]) continue;
        let dx0 = p0x[i]! - prevP0x[i]!;
        let dy0 = p0y[i]! - prevP0y[i]!;
        let dz0 = p0z[i]! - prevP0z[i]!;
        if (AutoMovieGeometryMath.hypot(dx0, dy0, dz0) > close4) { settled = false; break; }
        dx0 = pmx[i]! - prevPmx[i]!;
        dy0 = pmy[i]! - prevPmy[i]!;
        dz0 = pmz[i]! - prevPmz[i]!;
        if (AutoMovieGeometryMath.hypot(dx0, dy0, dz0) > close4) { settled = false; break; }
        dx0 = p1x[i]! - prevP1x[i]!;
        dy0 = p1y[i]! - prevP1y[i]!;
        dz0 = p1z[i]! - prevP1z[i]!;
        if (AutoMovieGeometryMath.hypot(dx0, dy0, dz0) > close4) { settled = false; break; }
      }
      if (settled) break;
    }

    for (let w = firstWish; w < afterWish; ++w) {
      const r = order[w]!;
      const second = times[r]!;
      let gx = 0;
      let gy = 0;
      let gz = 0;
      if (second === null) {
        const invPace = 1 / pace;
        gx = r0x[lower]! * invPace;
        gy = r0y[lower]! * invPace;
        gz = r0z[lower]! * invPace;
      } else if (second === begins) {
        gx = p0x[lower]!;
        gy = p0y[lower]!;
        gz = p0z[lower]!;
      } else {
        ensureWish(r);
        const rawP = wishPiece[r]!;
        const p = rawP < lower ? lower : rawP >= upper ? upper - 1 : rawP;
        const u = p === rawP ? wishU[r]! : second - intervals[p]!.begin;
        if (u === 0) {
          gx = p0x[p]!;
          gy = p0y[p]!;
          gz = p0z[p]!;
        } else if (u === seconds[p]) {
          gx = p1x[p]!;
          gy = p1y[p]!;
          gz = p1z[p]!;
        } else if (!hasLoad[p]) {
          gx = p0x[p]! + r0x[p]! * u;
          gy = p0y[p]! + r0y[p]! * u;
          gz = p0z[p]! + r0z[p]! * u;
        } else if (isShort[p]) {
          const flow = p === rawP ? null : shortFlowCoefficients(speed[p]!, u);
          const rise = flow ? flow.rise : wRise[r]!;
          const span = flow ? flow.span : wSpan[r]!;
          const fp0 = flow ? flow.p0 : wP0[r]!;
          const fp1 = flow ? flow.p1 : wP1[r]!;
          const fp2 = flow ? flow.p2 : wP2[r]!;
          gx = p0x[p]! + ((fp0 * l0x[p]! + fp1 * l1x[p]! + fp2 * l2x[p]!) + p0x[p]! * rise + r0x[p]! * span);
          gy = p0y[p]! + ((fp0 * l0y[p]! + fp1 * l1y[p]! + fp2 * l2y[p]!) + p0y[p]! * rise + r0y[p]! * span);
          gz = p0z[p]! + ((fp0 * l0z[p]! + fp1 * l1z[p]! + fp2 * l2z[p]!) + p0z[p]! * rise + r0z[p]! * span);
        } else {
          const down = p === rawP ? wDown[r]! : AutoMovieGeometryMath.exp(-speed[p]! * u);
          const up = p === rawP ? wUp[r]! : AutoMovieGeometryMath.exp(speed[p]! * (u - seconds[p]!));
          const u2iw2 = u * u + invW2[p]!;
          gx = l0x[p]! + l1x[p]! * u + l2x[p]! * u2iw2 + fdx[p]! * down + grx[p]! * up;
          gy = l0y[p]! + l1y[p]! * u + l2y[p]! * u2iw2 + fdy[p]! * down + gry[p]! * up;
          gz = l0z[p]! + l1z[p]! * u + l2z[p]! * u2iw2 + fdz[p]! * down + grz[p]! * up;
        }
      }
      const row = gains[r]!;
      if (gx !== 0 && Math.abs(gx) >= faint) row.set(node, gx);
      if (batch > 1 && gy !== 0 && Math.abs(gy) >= faint) row.set(node + 1, gy);
      if (batch > 2 && gz !== 0 && Math.abs(gz) >= faint) row.set(node + 2, gz);
    }
  }
  return result();
}

export namespace solveLeanGains {
  export interface IInterval {
    readonly begin: number;
    readonly seconds: number;
    readonly speed: number;
    readonly kept: number;
    readonly hasLoad: boolean;
    readonly spanBegin: number;
    readonly spanSeconds: number;
    readonly node0: number;
    readonly node1: number;
    readonly from: number;
    readonly to: number;
    readonly changes: readonly number[] | undefined;
  }

  export interface IProps {
    readonly intervals: readonly IInterval[];
    readonly moving: readonly { readonly phase: number }[];
    readonly wished: readonly { readonly second: number | null }[];
    readonly since: number;
    readonly over: number;
    readonly pace: number;
    readonly near: number;
    readonly close: number;
    readonly closes: boolean;
    readonly felt: number;
    readonly again: number;
    readonly faint: number;
  }
}

/** Scalar polynomial-forcing flow coefficients for `c'' = w²(c − p)` on a short piece (`w u ≤ 1`). */
function shortFlowCoefficients(speed: number, u: number) {
  const z: number = speed * u;
  const square: number = z * z;
  let odd = 0;
  let even = 0;
  for (let n = 16; n >= 2; n -= 2) {
    odd = (square * (1 + odd)) / (n * (n + 1));
    even = (square * (1 + even)) / ((n + 1) * (n + 2));
  }
  const rise: number = (square * (1 + even)) / 2;
  const span: number = u * (1 + odd);
  const gain: number = speed * z * (1 + odd);
  return {
    rise,
    span,
    gain,
    p0: -rise,
    p1: -u * odd,
    p2: -u * u * even,
    r0: -gain,
    r1: -rise,
    r2: -2 * u * odd,
  };
}
