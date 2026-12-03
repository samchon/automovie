import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineQuaternionNlerpDotThreshold } from "../../math/AutoMovieEngineQuaternionNlerpDotThreshold";
import { MotionKeyFraction as F } from "../../math/internal/MotionKeyFraction";
import type { AutoMovieEngineMotionKeyCurve as Curve } from "../AutoMovieEngineMotionKeyCurve";
import type { IAutoMovieEngineMotionKeyChannelRotation as Rotation } from "../IAutoMovieEngineMotionKeyChannelRotation";
import type { IAutoMovieEngineRefusal } from "../IAutoMovieEngineRefusal";
import { prepareMotionKeyClock } from "./prepareMotionKeyClock";
import { prepareMotionKeySegments } from "./prepareMotionKeySegments";

/**
 * Bind an aligned rotation curve to the shared clock.
 *
 * Stop arcs, stationary spans and certified two-key pass arcs supply
 * parent-frame radians per second.
 * The moving Godot cubic preserves the value across log-chart choices.
 */
export function prepareMotionKeyRotation(
  clock: prepareMotionKeyClock.IMotionKeyClock,
  channel: Rotation,
  paths: prepareMotionKeySegments.IMotionKeySourcePaths,
): Compiled | IAutoMovieEngineRefusal<"domain"> {
  const values: IAutoMovieQuaternion[] = [];
  for (const [i, value] of channel.values.entries()) {
    const scale: number = Math.max(
      Math.abs(value.x),
      Math.abs(value.y),
      Math.abs(value.z),
      Math.abs(value.w),
    );
    if (!(scale > 0 && Number.isFinite(scale)))
      return rotationDomain(paths.value(i), scale);
    const unit: IAutoMovieQuaternion =
      AutoMovieEngineQuaternion.normalize(value);
    const previous: IAutoMovieQuaternion | undefined = values.at(-1);
    values.push(
      previous !== undefined &&
        AutoMovieEngineQuaternion.dot(previous, unit) < 0
        ? { x: -unit.x, y: -unit.y, z: -unit.z, w: -unit.w }
        : unit,
    );
  }
  const spans: IRotationSpan[] = [];
  for (const [i, h] of clock.spans.entries()) {
    const a: IAutoMovieQuaternion = values[i]!;
    const b: IAutoMovieQuaternion = values[i + 1]!;
    if (
      channel.interpolation[i]!.type === "stop" &&
      channel.interpolation[i + 1]!.type === "stop"
    ) {
      spans.push(prepareStop(a, b, h));
      continue;
    }
    const behind: IAutoMovieQuaternion = values[i - 1] ?? a;
    const ahead: IAutoMovieQuaternion = values[i + 2] ?? b;
    if ([behind, b, ahead].every((q: IAutoMovieQuaternion): boolean =>
      q.x === a.x && q.y === a.y && q.z === a.z && q.w === a.w,
    )) {
      spans.push({
        restsAtEnds: true,
        at: (): IAutoMovieQuaternion => ({ ...a }),
        rate: zero,
        peak: 0,
        speedBound: 0,
      });
      continue;
    }
    const value: IRotationSpan["at"] | undefined = prepareSpherical(
      behind,
      a,
      b,
      ahead,
      clock.spans[i - 1],
      h,
      clock.spans[i + 1],
    );
    if (value === undefined)
      return rotationDomain(paths.value(i + 1), clock.times[i + 1]!);
    const span: IRotationSpan = {
      restsAtEnds: false,
      at: value,
      rate: undefined,
      peak: undefined,
      speedBound: undefined,
    };
    spans.push(
      values.length === 2 &&
        channel.interpolation[i]!.type === "pass" &&
        channel.interpolation[i + 1]!.type === "pass"
        ? prepareTwoKeyPass(a, b, h, span)
        : span,
    );
  }
  const measure: prepareMotionKeyClock.IMotionKeyMeasure<
    IAutoMovieQuaternion,
    IAutoMovieVector3 | undefined
  > = {
    value: (at: prepareMotionKeyClock.IMotionKeyLocation): IAutoMovieQuaternion =>
      at.type === "inside"
        ? spans[at.segment]!.at(at.share)
        : { ...values[at.key]! },
    rate: (
      at: prepareMotionKeyClock.IMotionKeyLocation,
      incoming: boolean,
    ): IAutoMovieVector3 | undefined => {
      if (at.type === "inside") return spans[at.segment]!.rate?.(at.share);
      if (at.type === "hold") return zero();
      const index: number = incoming ? at.key - 1 : at.key;
      const span: IRotationSpan | undefined = spans[index];
      if (span === undefined) return zero();
      return span.restsAtEnds ? zero() : undefined;
    },
  };
  const segments: readonly Curve.ISegment[] = Object.freeze(
    spans.map((span: IRotationSpan, i: number): Curve.ISegment =>
      Object.freeze({
        start: clock.times[i]!,
        end: clock.times[i + 1]!,
        speedBound: span.speedBound,
      }),
    ),
  );
  return {
    ...measure,
    prepared: Object.freeze({
      type: "rotation",
      times: clock.times,
      segments,
      peak: (index: number): number | undefined => spans[index]?.peak,
      ...prepareMotionKeyClock.bindMotionKeyMeasure(clock, measure),
    }),
  };
}

interface IRotationSpan {
  readonly restsAtEnds: boolean;
  readonly at: (u: number) => IAutoMovieQuaternion;
  readonly rate: ((u: number) => IAutoMovieVector3) | undefined;
  readonly speedBound: number | undefined;
  readonly peak: number | undefined;
}

type Compiled = prepareMotionKeySegments.ICompiledMotionKeyChannel<
  IAutoMovieQuaternion,
  IAutoMovieVector3 | undefined,
  Curve.IPreparedRotation
>;

function rotationDomain(
  axis: string,
  value: number,
): IAutoMovieEngineRefusal<"domain"> {
  return {
    success: false,
    type: "domain",
    axis,
    value,
    feasible: null,
    fix: "Use a nonzero finite rotation and key spacing with finite cubic weights.",
  };
}

function zero(): IAutoMovieVector3 {
  return { x: 0, y: 0, z: 0 };
}

function prepareTwoKeyPass(
  a: IAutoMovieQuaternion,
  b: IAutoMovieQuaternion,
  h: F.IMotionKeyFraction,
  span: IRotationSpan,
): IRotationSpan {
  const left: readonly F.IMotionKeyFraction[] = [a.x, a.y, a.z, a.w].map(
    F.from,
  );
  const right: readonly F.IMotionKeyFraction[] = [b.x, b.y, b.z, b.w].map(
    F.from,
  );
  const along: F.IMotionKeyFraction = dot(left, right);
  // The signed preblend has positive weights in the open span. Both
  // endpoint logs stay in one chart if their exact mutual dot is nonnegative.
  // Rounded hemisphere alignment alone can hide a small negative dot.
  if (along.numerator < 0n) return span;

  const cross: readonly F.IMotionKeyFraction[] = parentImaginary(left, right);
  const crossSquared: F.IMotionKeyFraction = dot(cross, cross);
  if (crossSquared.numerator === 0n)
    return { ...span, restsAtEnds: true, rate: zero, peak: 0, speedBound: 0 };

  // Godot's clamped neighbors repeat A and B. The guarded Barry–Goldman
  // weights add to one and B's total is u² + 2u²(1-u). The two logs commute,
  // canceling the preblend angle for either SLERP or the normalized chord.
  // The resulting angle share is 3u²-2u³, whose derivative peaks at 3/2.
  // Im(B conj(A)) points along the turn axis in the parent frame.
  const tangentGain: F.IMotionKeyFraction | undefined =
    along.numerator > 0n
      ? F.divide(F.make(3n), F.multiply(h, along))
      : undefined;
  // The binary64 value immediately above pi gives an exact rational cap.
  const piBound: number = F.round(
    F.divide(F.scale(F.from(3.1415926535897936), 3n, 2n), h),
    1,
  );
  // Bound the exact angle independently of libm: angle <= pi and
  // atan(s / c) <= s / c for s = |Im(B conj(A))| and c > 0.
  const tangentBound: number =
    tangentGain === undefined
      ? piBound
      : F.sqrt(
          F.multiply(crossSquared, F.multiply(tangentGain, tangentGain)),
          1,
        );
  const bound: number = Math.min(piBound, tangentBound);
  const resting: IRotationSpan = { ...span, restsAtEnds: true };
  if (!Number.isFinite(bound)) return resting;

  const length: number = F.sqrt(crossSquared, 0);
  // The small-angle limit avoids underflow before dividing by the clock span.
  // Here c is near one, and 0 <= x - atan(x) <= x³/3 for x = s/c.
  const gain: F.IMotionKeyFraction =
    length < 2 ** -27 && tangentGain !== undefined
      ? tangentGain
      : F.divide(
          F.scale(F.from(Math.atan2(length, F.round(along)) / length), 3n),
          h,
        );
  const midpoint: number[] = cross.map((value: F.IMotionKeyFraction): number =>
    F.round(F.multiply(value, gain)),
  );
  if (!midpoint.every(Number.isFinite)) return resting;
  const rounded: F.IMotionKeyFraction[] = midpoint.map(F.from);
  const roundedSquared: F.IMotionKeyFraction = dot(rounded, rounded);
  // Also enclose the norm of the rounded rate vector. Scaling by [0, 1]
  // cannot increase any component's magnitude after binary64 rounding.
  const speedBound: number = Math.max(bound, F.sqrt(roundedSquared, 1));
  if (!Number.isFinite(speedBound)) return resting;
  const [x, y, z]: number[] = midpoint;
  return {
    ...resting,
    rate: (u: number): IAutoMovieVector3 => {
      const share: number = Math.min(1, 4 * (u * (1 - u)));
      return { x: x! * share, y: y! * share, z: z! * share };
    },
    peak: F.sqrt(roundedSquared, 0),
    speedBound,
  };
}

/* Flash–Hogan minimum jerk over the same signed chord or sine-weighted arc. */
function prepareStop(
  a: IAutoMovieQuaternion,
  b: IAutoMovieQuaternion,
  h: F.IMotionKeyFraction,
): IRotationSpan {
  const arc: (u: number) => IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareSlerp(a, b);
  const at = (u: number): IAutoMovieQuaternion => arc(
    prepareMotionKeySegments.minimumJerkShare(u),
  );
  const cosine: number = AutoMovieEngineQuaternion.dot(a, b);
  const chord: boolean = cosine > AutoMovieEngineQuaternionNlerpDotThreshold;
  const theta: number = chord ? 0 : Math.acos(cosine);
  const sine: number = chord ? 1 : Math.sin(theta);
  const left: readonly F.IMotionKeyFraction[] = [a.x, a.y, a.z, a.w].map(
    F.from,
  );
  const right: readonly F.IMotionKeyFraction[] = [b.x, b.y, b.z, b.w].map(
    F.from,
  );
  const aa: F.IMotionKeyFraction = dot(left, left);
  const bb: F.IMotionKeyFraction = dot(right, right);
  const ab: F.IMotionKeyFraction = dot(left, right);
  const cross: readonly F.IMotionKeyFraction[] = parentImaginary(left, right);
  const crossSquared: F.IMotionKeyFraction = dot(cross, cross);
  if (crossSquared.numerator === 0n)
    return { restsAtEnds: true, at, rate: zero, peak: 0, speedBound: 0 };

  // Q = normalize(a f + b g). The exact normalized-weight derivative is
  // 2 Im(b conj(a)) (f g' - g f') / |a f + b g|² in parent coordinates.
  const wronskian: number = chord ? 1 : theta / sine;
  const gain: F.IMotionKeyFraction = F.divide(
    F.scale(F.from(wronskian), 15n, 4n),
    h,
  );
  const scaled: F.IMotionKeyFraction[] = cross.map(
    (value: F.IMotionKeyFraction): F.IMotionKeyFraction =>
      F.multiply(value, gain),
  );
  const [x, y, z]: number[] = scaled.map(
    (value: F.IMotionKeyFraction): number => F.round(value),
  );
  const l: number = F.round(aa);
  const r: number = F.round(bb);
  const d: number = F.round(ab);
  function norm(s: number): number {
    const f: number = chord ? 1 - s : Math.sin((1 - s) * theta) / sine;
    const g: number = chord ? s : Math.sin(s * theta) / sine;
    return f * (l * f + d * g) + g * (d * f + r * g);
  }

  // Positive weights sum to at least one. Project on a + b to bound the
  // norm below, and use theta / sin(theta) <= 2 on [0, pi/2].
  const m: F.IMotionKeyFraction = F.minimum(F.add(aa, ab), F.add(bb, ab));
  const k: F.IMotionKeyFraction = F.add(F.add(aa, bb), F.scale(ab, 2n));
  const multiplier: F.IMotionKeyFraction = F.divide(
    F.scale(k, chord ? 15n : 30n, 4n),
    F.multiply(h, F.multiply(m, m)),
  );
  const bound: number = F.sqrt(
    F.multiply(crossSquared, F.multiply(multiplier, multiplier)),
    1,
  );
  const speedBound: number | undefined = Number.isFinite(bound)
    ? bound
    : undefined;

  const rate: IRotationSpan["rate"] =
    speedBound !== undefined && [x!, y!, z!].every(Number.isFinite)
      ? (u: number): IAutoMovieVector3 => {
          const w: number = u * (1 - u);
          const factor: number = (16 * w * w) / norm(prepareMotionKeySegments.minimumJerkShare(u));
          return { x: x! * factor, y: y! * factor, z: z! * factor };
        }
      : undefined;

  // The midpoint is the analytic stop maximum for unit endpoints. This
  // numerical estimate uses the prepared branch and normalization at it.
  const midpointNorm: F.IMotionKeyFraction = F.from(norm(0.5));
  const peak: number = F.sqrt(
    F.divide(dot(scaled, scaled), F.multiply(midpointNorm, midpointNorm)),
    0,
  );
  return {
    restsAtEnds: true,
    at,
    rate,
    speedBound,
    peak: Number.isFinite(peak) ? peak : undefined,
  };
}

function dot(a: readonly F.IMotionKeyFraction[], b: readonly F.IMotionKeyFraction[]): F.IMotionKeyFraction {
  return a.reduce(
    (sum: F.IMotionKeyFraction, value: F.IMotionKeyFraction, i: number): F.IMotionKeyFraction =>
      F.add(sum, F.multiply(value, b[i]!)),
    F.zero,
  );
}

function parentImaginary(
  left: readonly F.IMotionKeyFraction[],
  right: readonly F.IMotionKeyFraction[],
): readonly F.IMotionKeyFraction[] {
  function component(i: number, j: number, k: number): F.IMotionKeyFraction {
    return F.add(
      F.subtract(
        F.multiply(left[3]!, right[i]!),
        F.multiply(right[3]!, left[i]!),
      ),
      F.subtract(
        F.multiply(left[j]!, right[k]!),
        F.multiply(left[k]!, right[j]!),
      ),
    );
  }
  return [component(0, 1, 2), component(1, 2, 0), component(2, 0, 1)];
}

/*
 * Godot 7c97c297793ce4711679491d34693a5719a79ebe, quaternion.cpp:217–251 and
 * math_funcs.h:385–405. Expand the guarded Barry–Goldman weights at preparation.
 */
function prepareSpherical(
  pre: IAutoMovieQuaternion,
  a: IAutoMovieQuaternion,
  b: IAutoMovieQuaternion,
  post: IAutoMovieQuaternion,
  behind: F.IMotionKeyFraction | undefined,
  duration: F.IMotionKeyFraction,
  beyond: F.IMotionKeyFraction | undefined,
): IRotationSpan["at"] | undefined {
  const arc: (u: number) => IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareSlerp(a, b);
  const hPre: F.IMotionKeyFraction = behind ?? F.zero;
  const hPost: F.IMotionKeyFraction = beyond ?? F.zero;
  const preShare: F.IMotionKeyFraction = F.divide(hPre, F.add(hPre, duration));
  const postShare: F.IMotionKeyFraction = F.divide(
    duration,
    F.add(duration, hPost),
  );
  const left: F.IMotionKeyFraction =
    behind === undefined ? F.zero : F.divide(duration, behind);
  const right: F.IMotionKeyFraction =
    beyond === undefined ? F.zero : F.divide(duration, beyond);
  const weights: ((u: number) => number)[] = [];
  for (let i: number = 0; i < 4; ++i) {
    const unit: F.IMotionKeyFraction[] = [F.zero, F.zero, F.zero, F.zero];
    unit[i] = F.one;
    const [p, f, t, q]: F.IMotionKeyFraction[] = unit;
    const a1: F.IMotionKeyFraction[] =
      behind === undefined ? [p!] : affine([p!], [f!], F.one, left);
    const a2: F.IMotionKeyFraction[] = affine([f!], [t!], F.zero, F.one);
    const a3: F.IMotionKeyFraction[] =
      beyond === undefined
        ? [q!]
        : affine([t!], [q!], F.scale(right, -1n), right);
    const b1: F.IMotionKeyFraction[] = affine(
      a1,
      a2,
      preShare,
      F.subtract(F.one, preShare),
    );
    const b2: F.IMotionKeyFraction[] = affine(a2, a3, F.zero, postShare);
    const coefficients: number[] = affine(b1, b2, F.zero, F.one).map(
      (coefficient: F.IMotionKeyFraction): number => F.round(coefficient),
    );
    if (
      coefficients.some(
        (value: number): boolean => Math.abs(value) > Number.MAX_VALUE / 64,
      )
    )
      return undefined;
    weights.push(
      (u: number): number =>
        coefficients[0]! +
        u * (coefficients[1]! + u * (coefficients[2]! + u * coefficients[3]!)),
    );
  }
  const controls: readonly IAutoMovieQuaternion[] = [pre, a, b, post];
  return (u: number): IAutoMovieQuaternion => {
    const blend: IAutoMovieQuaternion = arc(u);
    const inverse: IAutoMovieQuaternion =
      AutoMovieEngineQuaternion.inverse(blend);
    let x: number = 0;
    let y: number = 0;
    let z: number = 0;
    for (const [i, control] of controls.entries()) {
      const weight: number = weights[i]!(u);
      if (weight === 0) continue;
      const log: IAutoMovieVector3 = quaternionLog(
        AutoMovieEngineQuaternion.multiply(inverse, control),
      );
      x += weight * log.x;
      y += weight * log.y;
      z += weight * log.z;
    }
    return AutoMovieEngineQuaternion.normalize(
      AutoMovieEngineQuaternion.multiply(blend, quaternionExp({ x, y, z })),
    );
  };
}

function affine(
  a: readonly F.IMotionKeyFraction[],
  b: readonly F.IMotionKeyFraction[],
  start: F.IMotionKeyFraction,
  slope: F.IMotionKeyFraction,
): F.IMotionKeyFraction[] {
  const length: number = Math.max(a.length, b.length);
  const values: F.IMotionKeyFraction[] = new Array<F.IMotionKeyFraction>(length + 1).fill(
    F.zero,
  );
  for (let i: number = 0; i < length; ++i) {
    const left: F.IMotionKeyFraction = a[i] ?? F.zero;
    const difference: F.IMotionKeyFraction = F.subtract(b[i] ?? F.zero, left);
    values[i] = F.add(values[i]!, F.add(left, F.multiply(start, difference)));
    values[i + 1] = F.multiply(slope, difference);
  }
  return values;
}

function quaternionLog(q: IAutoMovieQuaternion): IAutoMovieVector3 {
  const length: number = Math.hypot(q.x, q.y, q.z);
  if (length === 0) return zero();
  const sign: number = q.w < 0 ? -1 : 1;
  const angle: number = sign * 2 * Math.atan2(length, Math.abs(q.w));
  return {
    x: (q.x / length) * angle,
    y: (q.y / length) * angle,
    z: (q.z / length) * angle,
  };
}

function quaternionExp(v: IAutoMovieVector3): IAutoMovieQuaternion {
  const angle: number = Math.hypot(v.x, v.y, v.z);
  if (angle === 0) return { ...zero(), w: 1 };
  const sine: number = Math.sin(angle / 2);
  return {
    x: (v.x / angle) * sine,
    y: (v.y / angle) * sine,
    z: (v.z / angle) * sine,
    w: Math.cos(angle / 2),
  };
}
