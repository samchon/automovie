import type { IAutoMovieStagedCurve } from "@automovie/interface";

/**
 * Closed-form Hermite endpoint-and-velocity warping and overshoot-free quintic
 * inertialization for moving-target approaches and smooth release transitions.
 *
 * For an approach curve `p(u)` over `u = (t - t0) / h in [0, 1]`, adds the exact
 * cubic Hermite correction:
 * `p*(u) = p(u) + (3u^2 - 2u^3) * deltaP + h * (u^3 - u^2) * deltaV`,
 * which preserves `(p(0), p'(0))` with zero jump and hits `(p(1) + deltaP, p'(1) + deltaV)`
 * at `u = 1` in O(1) without iterative re-solving.
 *
 * @reference [Unreal Engine 5.8](https://github.com/EpicGames/UnrealEngine/blob/5.8/Engine/Source/Runtime/Engine/Private/Animation/AnimNode_Inertialization.cpp): overshoot-free quintic inertialization (`CalcInertialFloat`).
 * @reference [Unreal Engine 5.8](https://github.com/EpicGames/UnrealEngine/blob/5.8/Engine/Source/Plugins/Animation/MotionWarping/Source/MotionWarping/Private/RootMotionModifier_SkewWarp.cpp): smooth endpoint warping.
 */
export function warpApproachCubic(
  curve: IAutoMovieStagedCurve,
  startSecond: number,
  endSecond: number,
  deltaValue: readonly number[],
  deltaRate: readonly number[],
): IAutoMovieStagedCurve {
  const duration: number = endSecond - startSecond;
  if (duration <= 0) return curve;
  const { kind, width, times, coefficients } = curve;
  const pieceCount: number = times.length - 1;
  const outTimes: Float64Array = times.slice();
  const outCoeffs: Float64Array = coefficients.slice();
  const invH: number = 1 / duration;
  const invH2: number = invH * invH;
  const invH3: number = invH2 * invH;

  for (let p: number = 0; p < pieceCount; ++p) {
    const tA: number = times[p]!;
    const tB: number = times[p + 1]!;
    if (tB <= startSecond || tA >= endSecond) continue;
    const s0: number = tA - startSecond;
    for (let c: number = 0; c < width; ++c) {
      const dp: number = deltaValue[c] ?? 0;
      const dv: number = deltaRate[c] ?? 0;
      if (dp === 0 && dv === 0) continue;
      // W(s) = w2 * s^2 + w3 * s^3 where s = t - startSecond.
      const w2: number = 3 * dp * invH2 - dv * invH;
      const w3: number = -2 * dp * invH3 + dv * invH2;
      // Shift W(s0 + tau) to local piece variable tau = t - tA:
      // c0 = w2*s0^2 + w3*s0^3
      // c1 = 2*w2*s0 + 3*w3*s0^2
      // c2 = w2 + 3*w3*s0
      // c3 = w3
      const s0Sq: number = s0 * s0;
      const base: number = 4 * (p * width + c);
      outCoeffs[base] = outCoeffs[base]! + w2 * s0Sq + w3 * s0Sq * s0;
      outCoeffs[base + 1] = outCoeffs[base + 1]! + 2 * w2 * s0 + 3 * w3 * s0Sq;
      outCoeffs[base + 2] = outCoeffs[base + 2]! + w2 + 3 * w3 * s0;
      outCoeffs[base + 3] = outCoeffs[base + 3]! + w3;
    }
  }
  return {
    kind,
    width,
    times: outTimes,
    coefficients: outCoeffs,
    ...(curve.repeats !== undefined ? { repeats: curve.repeats } : {}),
    ...(curve.terminal !== undefined ? { terminal: curve.terminal } : {}),
  };
}

export namespace warpApproachCubic {
  /** Quintic inertialization polynomial decaying `(x0, v0)` smoothly to `(0, 0)` without overshoot. */
  export interface IInertializer {
    /** Clamped blend duration in seconds (`<= -5 * x0 / v0` when `x0 * v0 < 0`). */
    readonly duration: number;
    readonly x0: number;
    readonly v0: number;
    readonly a0: number;
    readonly a: number;
    readonly b: number;
    readonly c: number;
  }

  /**
   * Build UE 5.8's exact overshoot-free quintic inertializer for an initial offset `x0`
   * and initial velocity `v0` over requested blend duration `requestedDuration`.
   */
  export function inertialize(
    x0: number,
    v0: number,
    requestedDuration: number,
  ): IInertializer {
    if (requestedDuration <= 0 || (x0 === 0 && v0 === 0)) {
      return { duration: 0, x0: 0, v0: 0, a0: 0, a: 0, b: 0, c: 0 };
    }
    const sign: number = x0 < 0 ? -1 : 1;
    const ax: number = sign * x0;
    const av: number = sign * v0;
    let t1: number = requestedDuration;
    if (av < 0 && ax > 0) {
      const cap: number = (-5 * ax) / av;
      if (cap < t1) t1 = cap;
    }
    if (t1 <= 1e-9) {
      return { duration: 0, x0: 0, v0: 0, a0: 0, a: 0, b: 0, c: 0 };
    }
    const t2: number = t1 * t1;
    const t3: number = t2 * t1;
    const t4: number = t3 * t1;
    const t5: number = t4 * t1;
    const a0Abs: number = Math.max(0, (-8 * t1 * av - 20 * ax) / t2);
    const aAbs: number = (-a0Abs * t2 - 6 * av * t1 - 12 * ax) / (2 * t5);
    const bAbs: number = (3 * a0Abs * t2 + 16 * av * t1 + 30 * ax) / (2 * t4);
    const cAbs: number = (-3 * a0Abs * t2 - 12 * av * t1 - 20 * ax) / (2 * t3);
    return {
      duration: t1,
      x0,
      v0,
      a0: sign * a0Abs,
      a: sign * aAbs,
      b: sign * bAbs,
      c: sign * cAbs,
    };
  }

  /** Evaluate an inertializer's offset and derivative at elapsed time `t >= 0`. */
  export function evaluateInertializer(
    poly: IInertializer,
    t: number,
  ): { readonly value: number; readonly rate: number } {
    if (poly.duration <= 0 || t >= poly.duration) return { value: 0, rate: 0 };
    const s: number = t < 0 ? 0 : t;
    const s2: number = s * s;
    const s3: number = s2 * s;
    const s4: number = s3 * s;
    const s5: number = s4 * s;
    return {
      value: poly.a * s5 + poly.b * s4 + poly.c * s3 + 0.5 * poly.a0 * s2 + poly.v0 * s + poly.x0,
      rate: 5 * poly.a * s4 + 4 * poly.b * s3 + 3 * poly.c * s2 + poly.a0 * s + poly.v0,
    };
  }
}
