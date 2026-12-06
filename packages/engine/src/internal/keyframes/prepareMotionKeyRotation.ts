import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { QUATERNION_NLERP_DOT_THRESHOLD } from "../rotation/QUATERNION_NLERP_DOT_THRESHOLD";
import { dot as dotQuaternion } from "../rotation/quaternion/dot";
import { inverse as inverseQuaternion } from "../rotation/quaternion/inverse";
import { multiply as multiplyQuaternion } from "../rotation/quaternion/multiply";
import { normalize as normalizeQuaternion } from "../rotation/quaternion/normalize";
import { prepareSlerp as prepareSlerpQuaternion } from "../rotation/quaternion/prepareSlerp";
import { type IMotionKeyFraction, toMotionKeyFraction, divideMotionKeyFractions, makeMotionKeyFraction, multiplyMotionKeyFractions, roundMotionKeyFraction, scaleMotionKeyFraction, sqrtMotionKeyFraction, minMotionKeyFraction, addMotionKeyFractions, MOTION_KEY_ZERO, subtractMotionKeyFractions, MOTION_KEY_ONE } from "../exact-polynomials/motionKeyFraction";
import type { AutoMovieEngineMotionKeyCurve as Curve } from "../../motion/AutoMovieEngineMotionKeyCurve";
import type { IAutoMovieEngineMotionKeyChannelRotation as Rotation } from "../../motion/IAutoMovieEngineMotionKeyChannelRotation";
import type { IAutoMovieEngineRefusal } from "../../motion/IAutoMovieEngineRefusal";
import {
  bindMotionKeyMeasure,
  type IMotionKeyClock,
  type IMotionKeyLocation,
  type IMotionKeyMeasure,
} from "./prepareMotionKeyClock";
import {
  type ICompiledMotionKeyChannel,
  type IMotionKeySourcePaths,
  minimumJerkShare,
} from "./prepareMotionKeySegments";

/**
 * Bind an aligned rotation curve to the shared clock.
 *
 * Stop arcs, stationary spans and certified two-key pass arcs supply
 * parent-frame radians per second.
 * The moving Godot cubic preserves the value across log-chart choices.
 */
export function prepareMotionKeyRotation(
  clock: IMotionKeyClock,
  channel: Rotation,
  paths: IMotionKeySourcePaths,
): Compiled | IAutoMovieEngineRefusal<"domain"> {
  const values: IAutoMovieQuaternion[] = [];
  for (const [i, value] of channel.values.entries()) {
    const scale: number = Math.max(
      Math.abs(value.x),
      Math.abs(value.y),
      Math.abs(value.z),
      Math.abs(value.w),
    );
    // A zero or infinite quaternion names no direction.
    if (scale === 0 || scale === Infinity)
      return rotationDomain(paths.value(i), scale);
    const unit: IAutoMovieQuaternion =
      normalizeQuaternion(value);
    const previous: IAutoMovieQuaternion | undefined = values.at(-1);
    values.push(
      previous !== undefined &&
        dotQuaternion(previous, unit) < 0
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
  const measure: IMotionKeyMeasure<
    IAutoMovieQuaternion,
    IAutoMovieVector3 | undefined
  > = {
    value: (at: IMotionKeyLocation): IAutoMovieQuaternion =>
      at.type === "inside"
        ? spans[at.segment]!.at(at.share)
        : { ...values[at.key]! },
    rate: (
      at: IMotionKeyLocation,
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
      ...bindMotionKeyMeasure(clock, measure),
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

type Compiled = ICompiledMotionKeyChannel<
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
  h: IMotionKeyFraction,
  span: IRotationSpan,
): IRotationSpan {
  const left: readonly IMotionKeyFraction[] = [a.x, a.y, a.z, a.w].map(
    toMotionKeyFraction,
  );
  const right: readonly IMotionKeyFraction[] = [b.x, b.y, b.z, b.w].map(
    toMotionKeyFraction,
  );
  const along: IMotionKeyFraction = dot(left, right);
  // The signed preblend has positive weights in the open span. Both
  // endpoint logs stay in one chart if their exact mutual dot is nonnegative.
  // Rounded hemisphere alignment alone can hide a small negative dot.
  if (along.numerator < 0n) return span;

  const cross: readonly IMotionKeyFraction[] = parentImaginary(left, right);
  const crossSquared: IMotionKeyFraction = dot(cross, cross);
  if (crossSquared.numerator === 0n)
    return { ...span, restsAtEnds: true, rate: zero, peak: 0, speedBound: 0 };

  // Godot's clamped neighbors repeat A and B. The guarded Barry–Goldman
  // weights add to one and B's total is u² + 2u²(1-u). The two logs commute,
  // canceling the preblend angle for either SLERP or the normalized chord.
  // The resulting angle share is 3u²-2u³, whose derivative peaks at 3/2.
  // Im(B conj(A)) points along the turn axis in the parent frame.
  const tangentGain: IMotionKeyFraction | undefined =
    along.numerator > 0n
      ? divideMotionKeyFractions(makeMotionKeyFraction(3n), multiplyMotionKeyFractions(h, along))
      : undefined;
  // The binary64 value immediately above pi gives an exact rational cap.
  const piBound: number = roundMotionKeyFraction(
    divideMotionKeyFractions(scaleMotionKeyFraction(toMotionKeyFraction(3.1415926535897936), 3n, 2n), h),
    1,
  );
  // Bound the exact angle independently of libm: angle <= pi and
  // atan(s / c) <= s / c for s = |Im(B conj(A))| and c > 0.
  const tangentBound: number =
    tangentGain === undefined
      ? piBound
      : sqrtMotionKeyFraction(
          multiplyMotionKeyFractions(crossSquared, multiplyMotionKeyFractions(tangentGain, tangentGain)),
          1,
        );
  const bound: number = Math.min(piBound, tangentBound);
  const resting: IRotationSpan = { ...span, restsAtEnds: true };
  // Rounding the exact bound can overflow binary64.
  if (bound === Infinity) return resting;

  const length: number = sqrtMotionKeyFraction(crossSquared, 0);
  // The small-angle limit avoids underflow before dividing by the clock span.
  // Here c is near one, and 0 <= x - atan(x) <= x³/3 for x = s/c.
  const gain: IMotionKeyFraction =
    length < 2 ** -27 && tangentGain !== undefined
      ? tangentGain
      : divideMotionKeyFractions(
          scaleMotionKeyFraction(toMotionKeyFraction(Math.atan2(length, roundMotionKeyFraction(along)) / length), 3n),
          h,
        );
  const midpoint: number[] = cross.map((value: IMotionKeyFraction): number =>
    roundMotionKeyFraction(multiplyMotionKeyFractions(value, gain)),
  );
  if (midpoint.some((value: number): boolean => Math.abs(value) === Infinity))
    return resting;
  const rounded: IMotionKeyFraction[] = midpoint.map(toMotionKeyFraction);
  const roundedSquared: IMotionKeyFraction = dot(rounded, rounded);
  // Also enclose the norm of the rounded rate vector. Scaling by [0, 1]
  // cannot increase any component's magnitude after binary64 rounding.
  const speedBound: number = Math.max(bound, sqrtMotionKeyFraction(roundedSquared, 1));
  if (speedBound === Infinity) return resting;
  const [x, y, z]: number[] = midpoint;
  return {
    ...resting,
    rate: (u: number): IAutoMovieVector3 => {
      const share: number = Math.min(1, 4 * (u * (1 - u)));
      return { x: x! * share, y: y! * share, z: z! * share };
    },
    peak: sqrtMotionKeyFraction(roundedSquared, 0),
    speedBound,
  };
}

/** Flash–Hogan minimum jerk over the same signed chord or sine-weighted arc. */
function prepareStop(
  a: IAutoMovieQuaternion,
  b: IAutoMovieQuaternion,
  h: IMotionKeyFraction,
): IRotationSpan {
  const arc: (u: number) => IAutoMovieQuaternion =
    prepareSlerpQuaternion(a, b);
  const at = (u: number): IAutoMovieQuaternion => arc(
    minimumJerkShare(u),
  );
  const cosine: number = dotQuaternion(a, b);
  const chord: boolean = cosine > QUATERNION_NLERP_DOT_THRESHOLD;
  const theta: number = chord ? 0 : Math.acos(cosine);
  const sine: number = chord ? 1 : Math.sin(theta);
  const left: readonly IMotionKeyFraction[] = [a.x, a.y, a.z, a.w].map(
    toMotionKeyFraction,
  );
  const right: readonly IMotionKeyFraction[] = [b.x, b.y, b.z, b.w].map(
    toMotionKeyFraction,
  );
  const aa: IMotionKeyFraction = dot(left, left);
  const bb: IMotionKeyFraction = dot(right, right);
  const ab: IMotionKeyFraction = dot(left, right);
  const cross: readonly IMotionKeyFraction[] = parentImaginary(left, right);
  const crossSquared: IMotionKeyFraction = dot(cross, cross);
  if (crossSquared.numerator === 0n)
    return { restsAtEnds: true, at, rate: zero, peak: 0, speedBound: 0 };

  // Q = normalize(a f + b g). The exact normalized-weight derivative is
  // 2 Im(b conj(a)) (f g' - g f') / |a f + b g|² in parent coordinates.
  const wronskian: number = chord ? 1 : theta / sine;
  const gain: IMotionKeyFraction = divideMotionKeyFractions(
    scaleMotionKeyFraction(toMotionKeyFraction(wronskian), 15n, 4n),
    h,
  );
  const scaled: IMotionKeyFraction[] = cross.map(
    (value: IMotionKeyFraction): IMotionKeyFraction =>
      multiplyMotionKeyFractions(value, gain),
  );
  const [x, y, z]: number[] = scaled.map(
    (value: IMotionKeyFraction): number => roundMotionKeyFraction(value),
  );
  const l: number = roundMotionKeyFraction(aa);
  const r: number = roundMotionKeyFraction(bb);
  const d: number = roundMotionKeyFraction(ab);
  function norm(s: number): number {
    const f: number = chord ? 1 - s : Math.sin((1 - s) * theta) / sine;
    const g: number = chord ? s : Math.sin(s * theta) / sine;
    return f * (l * f + d * g) + g * (d * f + r * g);
  }

  // Positive weights sum to at least one. Project on a + b to bound the
  // norm below, and use theta / sin(theta) <= 2 on [0, pi/2].
  const m: IMotionKeyFraction = minMotionKeyFraction(addMotionKeyFractions(aa, ab), addMotionKeyFractions(bb, ab));
  const k: IMotionKeyFraction = addMotionKeyFractions(addMotionKeyFractions(aa, bb), scaleMotionKeyFraction(ab, 2n));
  const multiplier: IMotionKeyFraction = divideMotionKeyFractions(
    scaleMotionKeyFraction(k, chord ? 15n : 30n, 4n),
    multiplyMotionKeyFractions(h, multiplyMotionKeyFractions(m, m)),
  );
  const bound: number = sqrtMotionKeyFraction(
    multiplyMotionKeyFractions(crossSquared, multiplyMotionKeyFractions(multiplier, multiplier)),
    1,
  );
  // Rounding the exact bound can overflow binary64.
  const speedBound: number | undefined = bound === Infinity ? undefined : bound;

  const rate: IRotationSpan["rate"] =
    speedBound !== undefined &&
    ![x!, y!, z!].some((value: number): boolean => Math.abs(value) === Infinity)
      ? (u: number): IAutoMovieVector3 => {
          const w: number = u * (1 - u);
          const factor: number = (16 * w * w) / norm(minimumJerkShare(u));
          return { x: x! * factor, y: y! * factor, z: z! * factor };
        }
      : undefined;

  // The midpoint is the analytic stop maximum for unit endpoints. This
  // numerical estimate uses the prepared branch and normalization at it.
  const midpointNorm: IMotionKeyFraction = toMotionKeyFraction(norm(0.5));
  const peak: number = sqrtMotionKeyFraction(
    divideMotionKeyFractions(dot(scaled, scaled), multiplyMotionKeyFractions(midpointNorm, midpointNorm)),
    0,
  );
  return {
    restsAtEnds: true,
    at,
    rate,
    speedBound,
    // Rounding the exact peak can overflow binary64.
    peak: peak === Infinity ? undefined : peak,
  };
}

function dot(a: readonly IMotionKeyFraction[], b: readonly IMotionKeyFraction[]): IMotionKeyFraction {
  return a.reduce(
    (sum: IMotionKeyFraction, value: IMotionKeyFraction, i: number): IMotionKeyFraction =>
      addMotionKeyFractions(sum, multiplyMotionKeyFractions(value, b[i]!)),
    MOTION_KEY_ZERO,
  );
}

function parentImaginary(
  left: readonly IMotionKeyFraction[],
  right: readonly IMotionKeyFraction[],
): readonly IMotionKeyFraction[] {
  function component(i: number, j: number, k: number): IMotionKeyFraction {
    return addMotionKeyFractions(
      subtractMotionKeyFractions(
        multiplyMotionKeyFractions(left[3]!, right[i]!),
        multiplyMotionKeyFractions(right[3]!, left[i]!),
      ),
      subtractMotionKeyFractions(
        multiplyMotionKeyFractions(left[j]!, right[k]!),
        multiplyMotionKeyFractions(left[k]!, right[j]!),
      ),
    );
  }
  return [component(0, 1, 2), component(1, 2, 0), component(2, 0, 1)];
}

/**
 * Godot 7c97c297793ce4711679491d34693a5719a79ebe, quaternion.cpp:217–251 and
 * math_funcs.h:385–405. Expand the guarded Barry–Goldman weights at preparation.
 */
function prepareSpherical(
  pre: IAutoMovieQuaternion,
  a: IAutoMovieQuaternion,
  b: IAutoMovieQuaternion,
  post: IAutoMovieQuaternion,
  behind: IMotionKeyFraction | undefined,
  duration: IMotionKeyFraction,
  beyond: IMotionKeyFraction | undefined,
): IRotationSpan["at"] | undefined {
  const arc: (u: number) => IAutoMovieQuaternion =
    prepareSlerpQuaternion(a, b);
  const hPre: IMotionKeyFraction = behind ?? MOTION_KEY_ZERO;
  const hPost: IMotionKeyFraction = beyond ?? MOTION_KEY_ZERO;
  const preShare: IMotionKeyFraction = divideMotionKeyFractions(hPre, addMotionKeyFractions(hPre, duration));
  const postShare: IMotionKeyFraction = divideMotionKeyFractions(
    duration,
    addMotionKeyFractions(duration, hPost),
  );
  const left: IMotionKeyFraction =
    behind === undefined ? MOTION_KEY_ZERO : divideMotionKeyFractions(duration, behind);
  const right: IMotionKeyFraction =
    beyond === undefined ? MOTION_KEY_ZERO : divideMotionKeyFractions(duration, beyond);
  const weights: ((u: number) => number)[] = [];
  for (let i: number = 0; i < 4; ++i) {
    const unit: IMotionKeyFraction[] = [MOTION_KEY_ZERO, MOTION_KEY_ZERO, MOTION_KEY_ZERO, MOTION_KEY_ZERO];
    unit[i] = MOTION_KEY_ONE;
    const [p, f, t, q]: IMotionKeyFraction[] = unit;
    const a1: IMotionKeyFraction[] =
      behind === undefined ? [p!] : affine([p!], [f!], MOTION_KEY_ONE, left);
    const a2: IMotionKeyFraction[] = affine([f!], [t!], MOTION_KEY_ZERO, MOTION_KEY_ONE);
    const a3: IMotionKeyFraction[] =
      beyond === undefined
        ? [q!]
        : affine([t!], [q!], scaleMotionKeyFraction(right, -1n), right);
    const b1: IMotionKeyFraction[] = affine(
      a1,
      a2,
      preShare,
      subtractMotionKeyFractions(MOTION_KEY_ONE, preShare),
    );
    const b2: IMotionKeyFraction[] = affine(a2, a3, MOTION_KEY_ZERO, postShare);
    const coefficients: number[] = affine(b1, b2, MOTION_KEY_ZERO, MOTION_KEY_ONE).map(
      (coefficient: IMotionKeyFraction): number => roundMotionKeyFraction(coefficient),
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
      inverseQuaternion(blend);
    let x: number = 0;
    let y: number = 0;
    let z: number = 0;
    for (const [i, control] of controls.entries()) {
      const weight: number = weights[i]!(u);
      if (weight === 0) continue;
      const log: IAutoMovieVector3 = quaternionLog(
        multiplyQuaternion(inverse, control),
      );
      x += weight * log.x;
      y += weight * log.y;
      z += weight * log.z;
    }
    return normalizeQuaternion(
      multiplyQuaternion(blend, quaternionExp({ x, y, z })),
    );
  };
}

function affine(
  a: readonly IMotionKeyFraction[],
  b: readonly IMotionKeyFraction[],
  start: IMotionKeyFraction,
  slope: IMotionKeyFraction,
): IMotionKeyFraction[] {
  const length: number = Math.max(a.length, b.length);
  const values: IMotionKeyFraction[] = new Array<IMotionKeyFraction>(length + 1).fill(
    MOTION_KEY_ZERO,
  );
  for (let i: number = 0; i < length; ++i) {
    const left: IMotionKeyFraction = a[i] ?? MOTION_KEY_ZERO;
    const difference: IMotionKeyFraction = subtractMotionKeyFractions(b[i] ?? MOTION_KEY_ZERO, left);
    values[i] = addMotionKeyFractions(values[i]!, addMotionKeyFractions(left, multiplyMotionKeyFractions(start, difference)));
    values[i + 1] = multiplyMotionKeyFractions(slope, difference);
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
