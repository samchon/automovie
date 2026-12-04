import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieEngineMath } from "../../math/AutoMovieEngineMath";
import { type IMotionKeyFraction, toMotionKeyFraction, sqrtMotionKeyFraction, scaleMotionKeyFraction, divideMotionKeyFractions, subtractMotionKeyFractions, MOTION_KEY_ZERO, addMotionKeyFractions, compareMotionKeyFractions, multiplyMotionKeyFractions, maxMotionKeyFraction, absMotionKeyFraction, roundMotionKeyFraction, MOTION_KEY_ONE } from "../exact-polynomials/motionKeyFraction";
import { solveUnitPolynomialRoots, type IUnitPolynomialRootInterval } from "../exact-polynomials/solveUnitPolynomialRoots";
import type { AutoMovieEngineMotionKeyCurve as Curve } from "../../motion/AutoMovieEngineMotionKeyCurve";
import type { IAutoMovieEngineMotionKeyChannelScalar as Scalar } from "../../motion/IAutoMovieEngineMotionKeyChannelScalar";
import type { IAutoMovieEngineMotionKeyChannelVector as Vector } from "../../motion/IAutoMovieEngineMotionKeyChannelVector";
import type { IAutoMovieEngineRefusal } from "../../motion/IAutoMovieEngineRefusal";
import {
  type IMotionKeyHull,
  motionKeyBox,
  motionKeyWithin,
  prepareMotionKeyBounds,
} from "./prepareMotionKeyBounds";
import {
  bindMotionKeyMeasure,
  type IMotionKeyClock,
  type IMotionKeyLocation,
  type IMotionKeyMeasure,
} from "./prepareMotionKeyClock";

type Interpolation = Scalar["interpolation"][number];
type Axis = "x" | "y" | "z";
type Refusal = IAutoMovieEngineRefusal<"domain" | "velocity">;

export interface IMotionKeySourcePaths {
  value(key: number): string;
  interpolation(key: number): string;
}

export interface ICompiledMotionKeyChannel<
  Value,
  Rate,
  Prepared,
> extends IMotionKeyMeasure<Value, Rate> {
  readonly prepared: Prepared;
}

/** Prepare scalar playback and its independent range and speed proofs. */
export function prepareMotionKeyScalar(
  clock: IMotionKeyClock,
  channel: Scalar,
  paths: IMotionKeySourcePaths,
  estimatePeak: boolean = true,
): ICompiledMotionKeyChannel<number, number, Curve.IPrepared> | Refusal {
  const values: number[] = [...channel.values];
  if (channel.angle === true)
    for (const [k, value] of channel.values.entries()) {
      if (!Number.isFinite(value)) return domain(paths.value(k), value);
      if (k === 0) continue;
      // Use the ordinary difference where it preserves the angular remainder.
      const diff: number = value - channel.values[k - 1]!;
      const difference: number =
        Math.abs(diff) <= 360
          ? diff
          : (value % 360) - (channel.values[k - 1]! % 360);
      values[k] =
        values[k - 1]! + AutoMovieEngineMath.shortestDegrees(difference);
    }
  const result = compile(
    clock,
    [{ values, interpolation: channel.interpolation }],
    paths,
    estimatePeak,
  );
  if (!result.success) return result;
  const { lanes, spans } = result;
  const measure: IMotionKeyMeasure<number, number> = bindLanes(
    lanes,
    spans,
    (read: (axis: number) => number): number => read(0),
  );
  const segments: readonly Curve.IScalarSegment[] = Object.freeze(
    spans.map((span: ISpan, i: number): Curve.IScalarSegment =>
      Object.freeze({
        start: clock.times[i]!,
        end: clock.times[i + 1]!,
        range: span.hulls[0]!.range,
        speedBound: span.speedBound,
      }),
    ),
  );
  const hulls: IMotionKeyHull[] = spans.map(
    (span: ISpan): IMotionKeyHull => span.hulls[0]!,
  );
  return {
    ...measure,
    prepared: Object.freeze({
      type: "scalar",
      times: clock.times,
      segments,
      peak: readPeaks(spans),
      within: (range: Curve.IRange): Curve.IWithin =>
        motionKeyWithin(values, hulls, range),
      ...bindMotionKeyMeasure(clock, measure),
    }),
  };
}

/** Prepare a vector through the same component compiler and joint speed proof. */
export function prepareMotionKeyVector(
  clock: IMotionKeyClock,
  channel: Vector,
  paths: IMotionKeySourcePaths,
  estimatePeak: boolean = true,
):
  | ICompiledMotionKeyChannel<
      IAutoMovieVector3,
      IAutoMovieVector3,
      Curve.IPreparedVector
    >
  | Refusal {
  const inputs: ILaneInput[] = (["x", "y", "z"] as const).map(
    (axis: Axis): ILaneInput => ({
      axis,
      values: channel.values.map(
        (value: IAutoMovieVector3): number => value[axis],
      ),
      interpolation: channel.interpolation.map(
        (key: Vector["interpolation"][number]): Interpolation =>
          key.type === "velocity"
            ? {
                type: "velocity",
                velocity: key.velocity[axis],
                ...(key.after === undefined ? {} : { after: key.after[axis] }),
              }
            : { type: key.type },
      ),
    }),
  );
  const result = compile(clock, inputs, paths, estimatePeak);
  if (!result.success) return result;
  const { lanes, spans } = result;
  const measure: IMotionKeyMeasure<IAutoMovieVector3, IAutoMovieVector3> =
    bindLanes(
      lanes,
      spans,
      (read: (axis: number) => number): IAutoMovieVector3 => ({
        x: read(0),
        y: read(1),
        z: read(2),
      }),
    );
  const segments: readonly Curve.IVectorSegment[] = Object.freeze(
    spans.map((span: ISpan, i: number): Curve.IVectorSegment =>
      Object.freeze({
        start: clock.times[i]!,
        end: clock.times[i + 1]!,
        box: motionKeyBox(span.hulls),
        speedBound: span.speedBound,
      }),
    ),
  );
  return {
    ...measure,
    prepared: Object.freeze({
      type: "vector",
      times: clock.times,
      segments,
      peak: readPeaks(spans),
      ...bindMotionKeyMeasure(clock, measure),
    }),
  };
}

export function minimumJerkShare(u: number): number {
  return u > 0.5
    ? 1 - minimumJerkShare(1 - u)
    : u * u * u * (10 + u * (-15 + 6 * u));
}

interface ILaneInput {
  readonly values: readonly number[];
  readonly interpolation: readonly Interpolation[];
  readonly axis?: Axis;
}

interface ILiveLane {
  readonly values: readonly number[];
  readonly incoming: readonly number[];
  readonly outgoing: readonly number[];
}

interface ILane extends ILaneInput, ILiveLane {
  readonly positions: readonly IMotionKeyFraction[];
  readonly slopes: readonly IMotionKeyFraction[];
}

interface IRate {
  readonly a: IMotionKeyFraction;
  readonly b: IMotionKeyFraction;
  readonly c: IMotionKeyFraction;
}

interface ILiveLaneSpan {
  readonly at: (u: number) => number;
  readonly speed: (u: number) => number;
}

interface ILaneSpan extends ILiveLaneSpan {
  readonly position: readonly IMotionKeyFraction[];
  readonly rates: readonly IMotionKeyFraction[];
}

interface ISpan {
  readonly stop: boolean;
  readonly lanes: readonly ILaneSpan[];
  readonly hulls: readonly IMotionKeyHull[];
  readonly speedBound: number;
  readonly peak: number | undefined;
}

interface ICompilation {
  readonly success: true;
  readonly lanes: readonly ILane[];
  readonly spans: readonly ISpan[];
}

function compile(
  clock: IMotionKeyClock,
  inputs: readonly ILaneInput[],
  paths: IMotionKeySourcePaths,
  estimatePeak: boolean,
): ICompilation | Refusal {
  const n: number = clock.times.length;
  for (let k: number = 0; k < n; ++k)
    for (const input of inputs) {
      const value: number = input.values[k]!;
      if (!Number.isFinite(value)) return domain(paths.value(k), value);
      const key: Interpolation = input.interpolation[k]!;
      if (key.type === "velocity") {
        if (
          (k > 0 || (k + 1 < n && key.after === undefined)) &&
          !Number.isFinite(key.velocity)
        )
          return domain(field(paths, input.axis, k, "velocity"), key.velocity);
        if (k + 1 < n && key.after !== undefined && !Number.isFinite(key.after))
          return domain(field(paths, input.axis, k, "after"), key.after);
      }
    }
  const lanes: ILane[] = inputs.map((input: ILaneInput): ILane =>
    prepareLane(input, clock.spans),
  );
  const admitted: boolean[][] = lanes.map((lane: ILane): boolean[] =>
    lane.slopes.map((slope: IMotionKeyFraction, i: number): boolean =>
      monotone(slope, toMotionKeyFraction(lane.outgoing[i]!), toMotionKeyFraction(lane.incoming[i + 1]!)),
    ),
  );
  for (let key: number = 0; key < n; ++key)
    for (const side of ["incoming", "outgoing"] as const) {
      const index: number = side === "incoming" ? key - 1 : key;
      if (index < 0 || index >= n - 1) continue;
      for (const [axis, lane] of lanes.entries()) {
        if (admitted[axis]![index]) continue;
        const interpolation: Interpolation = lane.interpolation[key]!;
        if (interpolation.type !== "velocity") continue;
        const authored: "velocity" | "after" =
          side === "outgoing" && interpolation.after !== undefined
            ? "after"
            : "velocity";
        const feasible: Curve.IRange | null = repair(lane, key, authored);
        const value: number =
          authored === "after" ? interpolation.after! : interpolation.velocity;
        const time: number = clock.times[key]!;
        const opposing: string = paths.interpolation(
          side === "incoming" ? key - 1 : key + 1,
        );
        return {
          success: false,
          type: "velocity",
          axis: field(paths, lane.axis, key, authored),
          value,
          feasible:
            feasible === null
              ? null
              : {
                  type: "range",
                  minimum: feasible.low,
                  maximum: feasible.high,
                  unit: "channel units/s",
                },
          fix:
            feasible === null
              ? `Change ${opposing} or add a turning key for segment ${index}'s ${side} tangent at ${time} s.`
              : `Use a rate in the feasible range for segment ${index}'s ${side} tangent at ${time} s.`,
        };
      }
    }

  const spans: ISpan[] = [];
  for (const [i, duration] of clock.spans.entries()) {
    const next: number = i + 1;
    const stop: boolean =
      inputs[0]!.interpolation[i]!.type === "stop" &&
      inputs[0]!.interpolation[next]!.type === "stop";
    if (admitted.some((lane: boolean[]): boolean => !lane[i]))
      return domain(paths.value(i), inputs[0]!.values[i]!);
    const compiled: ILaneSpan[] = lanes.map((lane: ILane): ILaneSpan =>
      prepareSpan(lane, i, duration, stop),
    );
    const bounds = prepareMotionKeyBounds(
      compiled.map(
        (lane: ILaneSpan): readonly IMotionKeyFraction[] => lane.position,
      ),
      compiled.map(
        (lane: ILaneSpan): readonly IMotionKeyFraction[] => lane.rates,
      ),
    );
    if (bounds === undefined)
      return domain(paths.value(next), inputs[0]!.values[next]!);
    let peak: number | undefined;
    if (estimatePeak)
      peak = stop
        ? sqrtMotionKeyFraction(
            normSquared(
              compiled.map(
                (lane: ILaneSpan): IMotionKeyFraction =>
                  scaleMotionKeyFraction(lane.rates[2]!, 3n, 8n),
              ),
            ),
            0,
          )
        : hermitePeak(
            compiled.map((lane: ILaneSpan, axis: number): IRate =>
              coefficients(
                lanes[axis]!.slopes[i]!,
                lane.rates[0]!,
                lane.rates[2]!,
              ),
            ),
          );
    spans.push({ stop, lanes: compiled, ...bounds, peak });
  }
  return { success: true, lanes, spans };
}

function domain(axis: string, value: number): Refusal {
  return {
    success: false,
    type: "domain",
    axis,
    value,
    feasible: null,
    fix: "Use values, tangents and key spacing with a finite curve and finite proof fields.",
  };
}

function field(
  paths: IMotionKeySourcePaths,
  axis: Axis | undefined,
  key: number,
  field: string,
): string {
  return `${paths.interpolation(key)}.${field}${axis === undefined ? "" : "." + axis}`;
}

function prepareLane(input: ILaneInput, spans: readonly IMotionKeyFraction[]): ILane {
  const positions: IMotionKeyFraction[] = input.values.map(toMotionKeyFraction);
  const slopes: IMotionKeyFraction[] = spans.map(
    (h: IMotionKeyFraction, i: number): IMotionKeyFraction =>
      divideMotionKeyFractions(subtractMotionKeyFractions(positions[i + 1]!, positions[i]!), h),
  );
  const n: number = input.values.length;
  const first: IMotionKeyFraction = slopes[0] ?? MOTION_KEY_ZERO;
  const last: IMotionKeyFraction = slopes.at(-1) ?? MOTION_KEY_ZERO;
  const before: IMotionKeyFraction = extrapolate(first, slopes[1] ?? first);
  const after: IMotionKeyFraction = extrapolate(last, slopes.at(-2) ?? last);
  const extended: readonly IMotionKeyFraction[] = [
    extrapolate(before, first),
    before,
    ...slopes,
    after,
    extrapolate(after, last),
  ];
  const incoming: number[] = [];
  const outgoing: number[] = [];
  for (const [k, key] of input.interpolation.entries()) {
    const tangent: number =
      key.type === "pass" && n > 1
        ? fit(
            extended[k]!,
            extended[k + 1]!,
            extended[k + 2]!,
            extended[k + 3]!,
          )
        : 0;
    incoming.push(key.type === "velocity" && k > 0 ? key.velocity : tangent);
    outgoing.push(
      key.type === "velocity" && k + 1 < n
        ? (key.after ?? key.velocity)
        : tangent,
    );
  }
  for (const [k, slope] of slopes.entries()) {
    const next: number = k + 1;
    const free0: boolean = input.interpolation[k]!.type === "pass";
    const free1: boolean = input.interpolation[next]!.type === "pass";
    if (!free0 && !free1) continue;
    const sign: number =
      slope.numerator > 0n ? 1 : slope.numerator < 0n ? -1 : 0;
    if (free0 && Math.sign(outgoing[k]!) !== sign) {
      incoming[k] = 0;
      outgoing[k] = 0;
    }
    if (free1 && Math.sign(incoming[next]!) !== sign) {
      incoming[next] = 0;
      outgoing[next] = 0;
    }
    const a: IMotionKeyFraction = square(toMotionKeyFraction(outgoing[k]!));
    const b: IMotionKeyFraction = square(toMotionKeyFraction(incoming[next]!));
    const radius: IMotionKeyFraction = scaleMotionKeyFraction(square(slope), 9n);
    const sum: IMotionKeyFraction = addMotionKeyFractions(a, b);
    if (compareMotionKeyFractions(sum, radius) <= 0) continue;
    const limitedA: IMotionKeyFraction = free1
      ? divideMotionKeyFractions(multiplyMotionKeyFractions(a, radius), sum)
      : maxMotionKeyFraction(MOTION_KEY_ZERO, subtractMotionKeyFractions(radius, b));
    const limitedB: IMotionKeyFraction = free0
      ? divideMotionKeyFractions(multiplyMotionKeyFractions(b, radius), sum)
      : maxMotionKeyFraction(MOTION_KEY_ZERO, subtractMotionKeyFractions(radius, a));
    if (free0) {
      const tangent: number = sign * sqrtMotionKeyFraction(limitedA, -1);
      incoming[k] = tangent;
      outgoing[k] = tangent;
    }
    if (free1) {
      const tangent: number = sign * sqrtMotionKeyFraction(limitedB, -1);
      incoming[next] = tangent;
      outgoing[next] = tangent;
    }
  }
  return { ...input, positions, slopes, incoming, outgoing };
}

/* Godot 7c97c297793ce4711679491d34693a5719a79ebe, animation.cpp:2519–2531. */
function fit(a: IMotionKeyFraction, b: IMotionKeyFraction, c: IMotionKeyFraction, d: IMotionKeyFraction): number {
  function weight(next: IMotionKeyFraction, prev: IMotionKeyFraction): IMotionKeyFraction {
    return addMotionKeyFractions(
      absMotionKeyFraction(subtractMotionKeyFractions(next, prev)),
      scaleMotionKeyFraction(absMotionKeyFraction(addMotionKeyFractions(next, prev)), 1n, 2n),
    );
  }
  const left: IMotionKeyFraction = weight(d, c);
  const right: IMotionKeyFraction = weight(b, a);
  const weightSum: IMotionKeyFraction = addMotionKeyFractions(left, right);
  const fitted: IMotionKeyFraction =
    weightSum.numerator === 0n
      ? scaleMotionKeyFraction(addMotionKeyFractions(b, c), 1n, 2n)
      : divideMotionKeyFractions(addMotionKeyFractions(multiplyMotionKeyFractions(left, b), multiplyMotionKeyFractions(right, c)), weightSum);
  const nearest: number = roundMotionKeyFraction(fitted);
  return Number.isFinite(nearest)
    ? nearest
    : Math.sign(nearest) * Number.MAX_VALUE;
}

function extrapolate(edge: IMotionKeyFraction, next: IMotionKeyFraction): IMotionKeyFraction {
  return subtractMotionKeyFractions(scaleMotionKeyFraction(edge, 2n), next);
}

function coefficients(slope: IMotionKeyFraction, m0: IMotionKeyFraction, m1: IMotionKeyFraction): IRate {
  return {
    a: scaleMotionKeyFraction(subtractMotionKeyFractions(addMotionKeyFractions(m0, m1), scaleMotionKeyFraction(slope, 2n)), 3n),
    b: subtractMotionKeyFractions(scaleMotionKeyFraction(slope, 6n), addMotionKeyFractions(scaleMotionKeyFraction(m0, 4n), scaleMotionKeyFraction(m1, 2n))),
    c: m0,
  };
}

/* Fritsch and Carlson 1980, Lemma 2, without normalized-slope rounding. */
function monotone(slope: IMotionKeyFraction, m0: IMotionKeyFraction, m1: IMotionKeyFraction): boolean {
  if (slope.numerator === 0n) return m0.numerator === 0n && m1.numerator === 0n;
  if (slope.numerator < 0n)
    return monotone(absMotionKeyFraction(slope), scaleMotionKeyFraction(m0, -1n), scaleMotionKeyFraction(m1, -1n));
  if (m0.numerator < 0n || m1.numerator < 0n) return false;
  const { a, b, c }: IRate = coefficients(slope, m0, m1);
  return (
    a.numerator <= 0n ||
    b.numerator >= 0n ||
    addMotionKeyFractions(scaleMotionKeyFraction(a, 2n), b).numerator <= 0n ||
    compareMotionKeyFractions(scaleMotionKeyFraction(multiplyMotionKeyFractions(a, c), 4n), square(b)) >= 0
  );
}

function repair(
  lane: ILane,
  k: number,
  field: "velocity" | "after",
): Curve.IRange | null {
  const key: Interpolation = lane.interpolation[k]!;
  if (key.type !== "velocity") return null;
  let low: number = -Infinity;
  let high: number = Infinity;
  for (const [index, opposite] of [
    [field === "velocity" && k > 0 ? k - 1 : -1, lane.outgoing[k - 1]],
    [
      (field === "after" || key.after === undefined) && k < lane.slopes.length
        ? k
        : -1,
      lane.incoming[k + 1],
    ],
  ] as const) {
    if (index < 0) continue;
    const signed: IMotionKeyFraction = lane.slopes[index]!;
    const negative: boolean = signed.numerator < 0n;
    const slope: IMotionKeyFraction = absMotionKeyFraction(signed);
    const held: IMotionKeyFraction = toMotionKeyFraction(
      negative ? -opposite! : opposite!,
    );
    const three: IMotionKeyFraction = scaleMotionKeyFraction(slope, 3n);
    const four: IMotionKeyFraction = scaleMotionKeyFraction(slope, 4n);
    if (held.numerator < 0n || compareMotionKeyFractions(held, four) > 0) return null;
    let from: IMotionKeyFraction = MOTION_KEY_ZERO;
    let to: IMotionKeyFraction = three;
    if (compareMotionKeyFractions(held, three) > 0) {
      const center: IMotionKeyFraction = scaleMotionKeyFraction(
        subtractMotionKeyFractions(scaleMotionKeyFraction(slope, 6n), held),
        1n,
        2n,
      );
      const radius: number = sqrtMotionKeyFraction(
        scaleMotionKeyFraction(multiplyMotionKeyFractions(held, subtractMotionKeyFractions(four, held)), 3n, 4n),
        -1,
      );
      from = subtractMotionKeyFractions(center, toMotionKeyFraction(radius));
      to = addMotionKeyFractions(center, toMotionKeyFraction(radius));
    }
    low = Math.max(low, roundMotionKeyFraction(negative ? scaleMotionKeyFraction(to, -1n) : from, 1));
    high = Math.min(high, roundMotionKeyFraction(negative ? scaleMotionKeyFraction(from, -1n) : to, -1));
  }
  return low <= high && Number.isFinite(low) && Number.isFinite(high)
    ? { low, high }
    : null;
}

function prepareSpan(
  lane: ILane,
  i: number,
  h: IMotionKeyFraction,
  stop: boolean,
): ILaneSpan {
  const left: IMotionKeyFraction = lane.positions[i]!;
  const right: IMotionKeyFraction = lane.positions[i + 1]!;
  const from: number = lane.values[i]!;
  const to: number = lane.values[i + 1]!;
  const slope: IMotionKeyFraction = lane.slopes[i]!;
  if (stop) {
    const peak: number = roundMotionKeyFraction(scaleMotionKeyFraction(slope, 15n, 8n));
    return {
      position: [left, left, left, right, right, right],
      rates: [MOTION_KEY_ZERO, MOTION_KEY_ZERO, scaleMotionKeyFraction(slope, 5n), MOTION_KEY_ZERO, MOTION_KEY_ZERO],
      at: (share: number): number => lerp(from, to, share),
      speed: (scale: number): number => peak * scale,
    };
  }
  const start: number = lane.outgoing[i]!;
  const end: number = lane.incoming[i + 1]!;
  const m0: IMotionKeyFraction = toMotionKeyFraction(start);
  const m1: IMotionKeyFraction = toMotionKeyFraction(end);
  const inner0: IMotionKeyFraction = addMotionKeyFractions(
    left,
    scaleMotionKeyFraction(multiplyMotionKeyFractions(h, m0), 1n, 3n),
  );
  const inner1: IMotionKeyFraction = subtractMotionKeyFractions(
    right,
    scaleMotionKeyFraction(multiplyMotionKeyFractions(h, m1), 1n, 3n),
  );
  const middle: IMotionKeyFraction = subtractMotionKeyFractions(
    scaleMotionKeyFraction(slope, 3n),
    addMotionKeyFractions(m0, m1),
  );
  const b: number = roundMotionKeyFraction(inner0);
  const c: number = roundMotionKeyFraction(inner1);
  const m: number = roundMotionKeyFraction(middle);
  return {
    position: [left, inner0, inner1, right],
    rates: [m0, middle, m1],
    at: (u: number): number => {
      const mid: number = lerp(b, c, u);
      return lerp(
        lerp(lerp(from, b, u), mid, u),
        lerp(mid, lerp(c, to, u), u),
        u,
      );
    },
    speed: (u: number): number => lerp(lerp(start, m, u), lerp(m, end, u), u),
  };
}

function minimumJerkRateScale(u: number): number {
  const w: number = u * (1 - u);
  return 16 * w * w;
}

function lerp(a: number, b: number, u: number): number {
  return Math.sign(a) === Math.sign(b) ? a + (b - a) * u : a * (1 - u) + b * u;
}

function readPeaks(
  spans: readonly ISpan[],
): (index: number) => number | undefined {
  const peaks: (number | undefined)[] = spans.map(
    (span: ISpan): number | undefined => span.peak,
  );
  return (index: number): number | undefined => peaks[index];
}

function bindLanes<T>(
  lanes: readonly ILane[],
  spans: readonly ISpan[],
  collect: (read: (axis: number) => number) => T,
): IMotionKeyMeasure<T, T> {
  const keys: ILiveLane[] = lanes.map(
    ({ values, incoming, outgoing }: ILane): ILiveLane => ({
      values,
      incoming,
      outgoing,
    }),
  );

  const playback: ILiveLaneSpan[][] = spans.map(
    (span: ISpan): ILiveLaneSpan[] =>
      span.lanes.map(
        ({ at, speed }: ILaneSpan): ILiveLaneSpan => ({ at, speed }),
      ),
  );
  const stops: boolean[] = spans.map((span: ISpan): boolean => span.stop);
  const last: number = spans.length;
  return {
    value: (at: IMotionKeyLocation): T => {
      if (at.type !== "inside")
        return collect((axis: number): number => keys[axis]!.values[at.key]!);
      const u: number = at.share;
      const share: number = stops[at.segment] ? minimumJerkShare(u) : u;
      return collect((axis: number): number =>
        playback[at.segment]![axis]!.at(share),
      );
    },
    rate: (at: IMotionKeyLocation, incoming: boolean): T => {
      if (at.type === "inside") {
        const u: number = at.share;
        const share: number = stops[at.segment] ? minimumJerkRateScale(u) : u;
        return collect((axis: number): number =>
          playback[at.segment]![axis]!.speed(share),
        );
      }
      if (at.type === "hold" || (incoming ? at.key === 0 : at.key === last))
        return collect((): number => 0);
      return collect(
        (axis: number): number =>
          (incoming ? keys[axis]!.incoming : keys[axis]!.outgoing)[at.key]!,
      );
    },
  };
}

function hermitePeak(rates: readonly IRate[]): number | undefined {
  const evaluate = ({ a, b, c }: IRate, u: IMotionKeyFraction): IMotionKeyFraction =>
    addMotionKeyFractions(c, multiplyMotionKeyFractions(u, addMotionKeyFractions(b, multiplyMotionKeyFractions(a, u))));
  const endpoint: IMotionKeyFraction = maxMotionKeyFraction(
    normSquared(rates.map(({ c }: IRate): IMotionKeyFraction => c)),
    normSquared(
      rates.map((v: IRate): IMotionKeyFraction => evaluate(v, MOTION_KEY_ONE)),
    ),
  );
  const vertices: (IMotionKeyFraction | undefined)[] = rates.map(
    ({ a, b }: IRate): IMotionKeyFraction | undefined =>
      a.numerator === 0n
        ? undefined
        : divideMotionKeyFractions(scaleMotionKeyFraction(b, -1n), scaleMotionKeyFraction(a, 2n)),
  );
  if (rates.length === 1) {
    const vertex: IMotionKeyFraction | undefined = vertices[0];
    const maximum: IMotionKeyFraction =
      vertex !== undefined &&
      compareMotionKeyFractions(vertex, MOTION_KEY_ZERO) > 0 &&
      compareMotionKeyFractions(vertex, MOTION_KEY_ONE) < 0
        ? maxMotionKeyFraction(endpoint, square(evaluate(rates[0]!, vertex)))
        : endpoint;
    return sqrtMotionKeyFraction(maximum, 0);
  }
  const stationarity: IMotionKeyFraction[] = [MOTION_KEY_ZERO, MOTION_KEY_ZERO, MOTION_KEY_ZERO, MOTION_KEY_ZERO];
  for (const { a, b, c } of rates) {
    stationarity[0] = addMotionKeyFractions(stationarity[0]!, multiplyMotionKeyFractions(b, c));
    stationarity[1] = addMotionKeyFractions(
      stationarity[1]!,
      addMotionKeyFractions(square(b), scaleMotionKeyFraction(multiplyMotionKeyFractions(a, c), 2n)),
    );
    stationarity[2] = addMotionKeyFractions(stationarity[2]!, scaleMotionKeyFraction(multiplyMotionKeyFractions(a, b), 3n));
    stationarity[3] = addMotionKeyFractions(stationarity[3]!, scaleMotionKeyFraction(square(a), 2n));
  }
  return solveUnitPolynomialRoots(
    stationarity,
    (roots: readonly IUnitPolynomialRootInterval[]): number | undefined => {
      let lower: IMotionKeyFraction = endpoint;
      let upper: IMotionKeyFraction = endpoint;
      for (const { low, high } of roots) {
        // Any real sample lower-bounds the global peak. Each axis's exact
        // quadratic extrema enclose its speed component around every root.
        const center: IMotionKeyFraction = scaleMotionKeyFraction(addMotionKeyFractions(low, high), 1n, 2n);
        let lowerSquared: IMotionKeyFraction = MOTION_KEY_ZERO;
        let upperSquared: IMotionKeyFraction = MOTION_KEY_ZERO;
        for (const [axis, rate] of rates.entries()) {
          const vertex: IMotionKeyFraction | undefined = vertices[axis];
          let max: IMotionKeyFraction = maxMotionKeyFraction(
            square(evaluate(rate, low)),
            square(evaluate(rate, high)),
          );
          if (
            vertex !== undefined &&
            compareMotionKeyFractions(low, vertex) < 0 &&
            compareMotionKeyFractions(vertex, high) < 0
          )
            max = maxMotionKeyFraction(max, square(evaluate(rate, vertex)));
          lowerSquared = addMotionKeyFractions(lowerSquared, square(evaluate(rate, center)));
          upperSquared = addMotionKeyFractions(upperSquared, max);
        }
        lower = maxMotionKeyFraction(lower, lowerSquared);
        upper = maxMotionKeyFraction(upper, upperSquared);
      }
      if (compareMotionKeyFractions(lower, upper) === 0) return sqrtMotionKeyFraction(lower, 0);
      const L: number = sqrtMotionKeyFraction(lower, -1);
      const U: number = sqrtMotionKeyFraction(upper, 1);
      if (!Number.isFinite(U)) return undefined;
      const estimate: number = sqrtMotionKeyFraction(lower, 0);
      const floor: IMotionKeyFraction = toMotionKeyFraction(L);
      const rounded: IMotionKeyFraction = toMotionKeyFraction(estimate);
      const tolerance: IMotionKeyFraction = maxMotionKeyFraction(
        scaleMotionKeyFraction(floor, 1n, 1n << 40n),
        toMotionKeyFraction(Number.MIN_VALUE),
      );
      return compareMotionKeyFractions(
        maxMotionKeyFraction(subtractMotionKeyFractions(rounded, floor), subtractMotionKeyFractions(toMotionKeyFraction(U), rounded)),
        tolerance,
      ) <= 0
        ? estimate
        : undefined;
    },
  );
}

function square(value: IMotionKeyFraction): IMotionKeyFraction {
  return multiplyMotionKeyFractions(value, value);
}

function normSquared(values: readonly IMotionKeyFraction[]): IMotionKeyFraction {
  return values.reduce(
    (sum: IMotionKeyFraction, value: IMotionKeyFraction): IMotionKeyFraction =>
      addMotionKeyFractions(sum, square(value)),
    MOTION_KEY_ZERO,
  );
}
