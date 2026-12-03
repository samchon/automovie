import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieEngineMath } from "../../math/AutoMovieEngineMath";
import { MotionKeyFraction as F } from "../../math/internal/MotionKeyFraction";
import { solveUnitPolynomialRoots } from "../../math/internal/solveUnitPolynomialRoots";
import type { AutoMovieEngineMotionKeyCurve as Curve } from "../AutoMovieEngineMotionKeyCurve";
import type { IAutoMovieEngineMotionKeyChannelScalar as Scalar } from "../IAutoMovieEngineMotionKeyChannelScalar";
import type { IAutoMovieEngineMotionKeyChannelVector as Vector } from "../IAutoMovieEngineMotionKeyChannelVector";
import type { IAutoMovieEngineRefusal } from "../IAutoMovieEngineRefusal";
import { prepareMotionKeyBounds } from "./prepareMotionKeyBounds";
import { prepareMotionKeyClock } from "./prepareMotionKeyClock";

type Interpolation = Scalar["interpolation"][number];
type Axis = "x" | "y" | "z";
type Refusal = IAutoMovieEngineRefusal<"domain" | "velocity">;

export namespace prepareMotionKeySegments {
  export interface IMotionKeySourcePaths {
    value(key: number): string;
    interpolation(key: number): string;
  }

  export interface ICompiledMotionKeyChannel<
    Value,
    Rate,
    Prepared,
  > extends prepareMotionKeyClock.IMotionKeyMeasure<Value, Rate> {
    readonly prepared: Prepared;
  }

  /** Prepare scalar playback and its independent range and speed proofs. */
  export function prepareMotionKeyScalar(
    clock: prepareMotionKeyClock.IMotionKeyClock,
    channel: Scalar,
    paths: prepareMotionKeySegments.IMotionKeySourcePaths,
    estimatePeak: boolean = true,
  ): prepareMotionKeySegments.ICompiledMotionKeyChannel<number, number, Curve.IPrepared> | Refusal {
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
    const measure: prepareMotionKeyClock.IMotionKeyMeasure<number, number> = bindLanes(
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
    const hulls: prepareMotionKeyBounds.IMotionKeyHull[] = spans.map(
      (span: ISpan): prepareMotionKeyBounds.IMotionKeyHull => span.hulls[0]!,
    );
    return {
      ...measure,
      prepared: Object.freeze({
        type: "scalar",
        times: clock.times,
        segments,
        peak: readPeaks(spans),
        within: (range: Curve.IRange): Curve.IWithin =>
          prepareMotionKeyBounds.motionKeyWithin(values, hulls, range),
        ...prepareMotionKeyClock.bindMotionKeyMeasure(clock, measure),
      }),
    };
  }

  /** Prepare a vector through the same component compiler and joint speed proof. */
  export function prepareMotionKeyVector(
    clock: prepareMotionKeyClock.IMotionKeyClock,
    channel: Vector,
    paths: prepareMotionKeySegments.IMotionKeySourcePaths,
    estimatePeak: boolean = true,
  ):
    | prepareMotionKeySegments.ICompiledMotionKeyChannel<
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
    const measure: prepareMotionKeyClock.IMotionKeyMeasure<IAutoMovieVector3, IAutoMovieVector3> =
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
          box: prepareMotionKeyBounds.motionKeyBox(span.hulls),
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
        ...prepareMotionKeyClock.bindMotionKeyMeasure(clock, measure),
      }),
    };
  }

  export function minimumJerkShare(u: number): number {
    return u > 0.5
      ? 1 - prepareMotionKeySegments.minimumJerkShare(1 - u)
      : u * u * u * (10 + u * (-15 + 6 * u));
  }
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
  readonly positions: readonly F.IMotionKeyFraction[];
  readonly slopes: readonly F.IMotionKeyFraction[];
}

interface IRate {
  readonly a: F.IMotionKeyFraction;
  readonly b: F.IMotionKeyFraction;
  readonly c: F.IMotionKeyFraction;
}

interface ILiveLaneSpan {
  readonly at: (u: number) => number;
  readonly speed: (u: number) => number;
}

interface ILaneSpan extends ILiveLaneSpan {
  readonly position: readonly F.IMotionKeyFraction[];
  readonly rates: readonly F.IMotionKeyFraction[];
}

interface ISpan {
  readonly stop: boolean;
  readonly lanes: readonly ILaneSpan[];
  readonly hulls: readonly prepareMotionKeyBounds.IMotionKeyHull[];
  readonly speedBound: number;
  readonly peak: number | undefined;
}

interface ICompilation {
  readonly success: true;
  readonly lanes: readonly ILane[];
  readonly spans: readonly ISpan[];
}

function compile(
  clock: prepareMotionKeyClock.IMotionKeyClock,
  inputs: readonly ILaneInput[],
  paths: prepareMotionKeySegments.IMotionKeySourcePaths,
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
    lane.slopes.map((slope: F.IMotionKeyFraction, i: number): boolean =>
      monotone(slope, F.from(lane.outgoing[i]!), F.from(lane.incoming[i + 1]!)),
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
        (lane: ILaneSpan): readonly F.IMotionKeyFraction[] => lane.position,
      ),
      compiled.map(
        (lane: ILaneSpan): readonly F.IMotionKeyFraction[] => lane.rates,
      ),
    );
    if (bounds === undefined)
      return domain(paths.value(next), inputs[0]!.values[next]!);
    let peak: number | undefined;
    if (estimatePeak)
      peak = stop
        ? F.sqrt(
            normSquared(
              compiled.map(
                (lane: ILaneSpan): F.IMotionKeyFraction =>
                  F.scale(lane.rates[2]!, 3n, 8n),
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
  paths: prepareMotionKeySegments.IMotionKeySourcePaths,
  axis: Axis | undefined,
  key: number,
  field: string,
): string {
  return `${paths.interpolation(key)}.${field}${axis === undefined ? "" : "." + axis}`;
}

function prepareLane(input: ILaneInput, spans: readonly F.IMotionKeyFraction[]): ILane {
  const positions: F.IMotionKeyFraction[] = input.values.map(F.from);
  const slopes: F.IMotionKeyFraction[] = spans.map(
    (h: F.IMotionKeyFraction, i: number): F.IMotionKeyFraction =>
      F.divide(F.subtract(positions[i + 1]!, positions[i]!), h),
  );
  const n: number = input.values.length;
  const first: F.IMotionKeyFraction = slopes[0] ?? F.zero;
  const last: F.IMotionKeyFraction = slopes.at(-1) ?? F.zero;
  const before: F.IMotionKeyFraction = extrapolate(first, slopes[1] ?? first);
  const after: F.IMotionKeyFraction = extrapolate(last, slopes.at(-2) ?? last);
  const extended: readonly F.IMotionKeyFraction[] = [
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
    const a: F.IMotionKeyFraction = square(F.from(outgoing[k]!));
    const b: F.IMotionKeyFraction = square(F.from(incoming[next]!));
    const radius: F.IMotionKeyFraction = F.scale(square(slope), 9n);
    const sum: F.IMotionKeyFraction = F.add(a, b);
    if (F.compare(sum, radius) <= 0) continue;
    const limitedA: F.IMotionKeyFraction = free1
      ? F.divide(F.multiply(a, radius), sum)
      : F.maximum(F.zero, F.subtract(radius, b));
    const limitedB: F.IMotionKeyFraction = free0
      ? F.divide(F.multiply(b, radius), sum)
      : F.maximum(F.zero, F.subtract(radius, a));
    if (free0) {
      const tangent: number = sign * F.sqrt(limitedA, -1);
      incoming[k] = tangent;
      outgoing[k] = tangent;
    }
    if (free1) {
      const tangent: number = sign * F.sqrt(limitedB, -1);
      incoming[next] = tangent;
      outgoing[next] = tangent;
    }
  }
  return { ...input, positions, slopes, incoming, outgoing };
}

/* Godot 7c97c297793ce4711679491d34693a5719a79ebe, animation.cpp:2519–2531. */
function fit(a: F.IMotionKeyFraction, b: F.IMotionKeyFraction, c: F.IMotionKeyFraction, d: F.IMotionKeyFraction): number {
  function weight(next: F.IMotionKeyFraction, prev: F.IMotionKeyFraction): F.IMotionKeyFraction {
    return F.add(
      F.absolute(F.subtract(next, prev)),
      F.scale(F.absolute(F.add(next, prev)), 1n, 2n),
    );
  }
  const left: F.IMotionKeyFraction = weight(d, c);
  const right: F.IMotionKeyFraction = weight(b, a);
  const weightSum: F.IMotionKeyFraction = F.add(left, right);
  const fitted: F.IMotionKeyFraction =
    weightSum.numerator === 0n
      ? F.scale(F.add(b, c), 1n, 2n)
      : F.divide(F.add(F.multiply(left, b), F.multiply(right, c)), weightSum);
  const nearest: number = F.round(fitted);
  return Number.isFinite(nearest)
    ? nearest
    : Math.sign(nearest) * Number.MAX_VALUE;
}

function extrapolate(edge: F.IMotionKeyFraction, next: F.IMotionKeyFraction): F.IMotionKeyFraction {
  return F.subtract(F.scale(edge, 2n), next);
}

function coefficients(slope: F.IMotionKeyFraction, m0: F.IMotionKeyFraction, m1: F.IMotionKeyFraction): IRate {
  return {
    a: F.scale(F.subtract(F.add(m0, m1), F.scale(slope, 2n)), 3n),
    b: F.subtract(F.scale(slope, 6n), F.add(F.scale(m0, 4n), F.scale(m1, 2n))),
    c: m0,
  };
}

/* Fritsch and Carlson 1980, Lemma 2, without normalized-slope rounding. */
function monotone(slope: F.IMotionKeyFraction, m0: F.IMotionKeyFraction, m1: F.IMotionKeyFraction): boolean {
  if (slope.numerator === 0n) return m0.numerator === 0n && m1.numerator === 0n;
  if (slope.numerator < 0n)
    return monotone(F.absolute(slope), F.scale(m0, -1n), F.scale(m1, -1n));
  if (m0.numerator < 0n || m1.numerator < 0n) return false;
  const { a, b, c }: IRate = coefficients(slope, m0, m1);
  return (
    a.numerator <= 0n ||
    b.numerator >= 0n ||
    F.add(F.scale(a, 2n), b).numerator <= 0n ||
    F.compare(F.scale(F.multiply(a, c), 4n), square(b)) >= 0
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
    const signed: F.IMotionKeyFraction = lane.slopes[index]!;
    const negative: boolean = signed.numerator < 0n;
    const slope: F.IMotionKeyFraction = F.absolute(signed);
    const held: F.IMotionKeyFraction = F.from(
      negative ? -opposite! : opposite!,
    );
    const three: F.IMotionKeyFraction = F.scale(slope, 3n);
    const four: F.IMotionKeyFraction = F.scale(slope, 4n);
    if (held.numerator < 0n || F.compare(held, four) > 0) return null;
    let from: F.IMotionKeyFraction = F.zero;
    let to: F.IMotionKeyFraction = three;
    if (F.compare(held, three) > 0) {
      const center: F.IMotionKeyFraction = F.scale(
        F.subtract(F.scale(slope, 6n), held),
        1n,
        2n,
      );
      const radius: number = F.sqrt(
        F.scale(F.multiply(held, F.subtract(four, held)), 3n, 4n),
        -1,
      );
      from = F.subtract(center, F.from(radius));
      to = F.add(center, F.from(radius));
    }
    low = Math.max(low, F.round(negative ? F.scale(to, -1n) : from, 1));
    high = Math.min(high, F.round(negative ? F.scale(from, -1n) : to, -1));
  }
  return low <= high && Number.isFinite(low) && Number.isFinite(high)
    ? { low, high }
    : null;
}

function prepareSpan(
  lane: ILane,
  i: number,
  h: F.IMotionKeyFraction,
  stop: boolean,
): ILaneSpan {
  const left: F.IMotionKeyFraction = lane.positions[i]!;
  const right: F.IMotionKeyFraction = lane.positions[i + 1]!;
  const from: number = lane.values[i]!;
  const to: number = lane.values[i + 1]!;
  const slope: F.IMotionKeyFraction = lane.slopes[i]!;
  if (stop) {
    const peak: number = F.round(F.scale(slope, 15n, 8n));
    return {
      position: [left, left, left, right, right, right],
      rates: [F.zero, F.zero, F.scale(slope, 5n), F.zero, F.zero],
      at: (share: number): number => lerp(from, to, share),
      speed: (scale: number): number => peak * scale,
    };
  }
  const start: number = lane.outgoing[i]!;
  const end: number = lane.incoming[i + 1]!;
  const m0: F.IMotionKeyFraction = F.from(start);
  const m1: F.IMotionKeyFraction = F.from(end);
  const inner0: F.IMotionKeyFraction = F.add(
    left,
    F.scale(F.multiply(h, m0), 1n, 3n),
  );
  const inner1: F.IMotionKeyFraction = F.subtract(
    right,
    F.scale(F.multiply(h, m1), 1n, 3n),
  );
  const middle: F.IMotionKeyFraction = F.subtract(
    F.scale(slope, 3n),
    F.add(m0, m1),
  );
  const b: number = F.round(inner0);
  const c: number = F.round(inner1);
  const m: number = F.round(middle);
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
): prepareMotionKeyClock.IMotionKeyMeasure<T, T> {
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
    value: (at: prepareMotionKeyClock.IMotionKeyLocation): T => {
      if (at.type !== "inside")
        return collect((axis: number): number => keys[axis]!.values[at.key]!);
      const u: number = at.share;
      const share: number = stops[at.segment] ? prepareMotionKeySegments.minimumJerkShare(u) : u;
      return collect((axis: number): number =>
        playback[at.segment]![axis]!.at(share),
      );
    },
    rate: (at: prepareMotionKeyClock.IMotionKeyLocation, incoming: boolean): T => {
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
  const evaluate = ({ a, b, c }: IRate, u: F.IMotionKeyFraction): F.IMotionKeyFraction =>
    F.add(c, F.multiply(u, F.add(b, F.multiply(a, u))));
  const endpoint: F.IMotionKeyFraction = F.maximum(
    normSquared(rates.map(({ c }: IRate): F.IMotionKeyFraction => c)),
    normSquared(
      rates.map((v: IRate): F.IMotionKeyFraction => evaluate(v, F.one)),
    ),
  );
  const vertices: (F.IMotionKeyFraction | undefined)[] = rates.map(
    ({ a, b }: IRate): F.IMotionKeyFraction | undefined =>
      a.numerator === 0n
        ? undefined
        : F.divide(F.scale(b, -1n), F.scale(a, 2n)),
  );
  if (rates.length === 1) {
    const vertex: F.IMotionKeyFraction | undefined = vertices[0];
    const maximum: F.IMotionKeyFraction =
      vertex !== undefined &&
      F.compare(vertex, F.zero) > 0 &&
      F.compare(vertex, F.one) < 0
        ? F.maximum(endpoint, square(evaluate(rates[0]!, vertex)))
        : endpoint;
    return F.sqrt(maximum, 0);
  }
  const stationarity: F.IMotionKeyFraction[] = [F.zero, F.zero, F.zero, F.zero];
  for (const { a, b, c } of rates) {
    stationarity[0] = F.add(stationarity[0]!, F.multiply(b, c));
    stationarity[1] = F.add(
      stationarity[1]!,
      F.add(square(b), F.scale(F.multiply(a, c), 2n)),
    );
    stationarity[2] = F.add(stationarity[2]!, F.scale(F.multiply(a, b), 3n));
    stationarity[3] = F.add(stationarity[3]!, F.scale(square(a), 2n));
  }
  return solveUnitPolynomialRoots(
    stationarity,
    (roots: readonly solveUnitPolynomialRoots.IUnitPolynomialRootInterval[]): number | undefined => {
      let lower: F.IMotionKeyFraction = endpoint;
      let upper: F.IMotionKeyFraction = endpoint;
      for (const { low, high } of roots) {
        // Any real sample lower-bounds the global peak. Each axis's exact
        // quadratic extrema enclose its speed component around every root.
        const center: F.IMotionKeyFraction = F.scale(F.add(low, high), 1n, 2n);
        let lowerSquared: F.IMotionKeyFraction = F.zero;
        let upperSquared: F.IMotionKeyFraction = F.zero;
        for (const [axis, rate] of rates.entries()) {
          const vertex: F.IMotionKeyFraction | undefined = vertices[axis];
          let max: F.IMotionKeyFraction = F.maximum(
            square(evaluate(rate, low)),
            square(evaluate(rate, high)),
          );
          if (
            vertex !== undefined &&
            F.compare(low, vertex) < 0 &&
            F.compare(vertex, high) < 0
          )
            max = F.maximum(max, square(evaluate(rate, vertex)));
          lowerSquared = F.add(lowerSquared, square(evaluate(rate, center)));
          upperSquared = F.add(upperSquared, max);
        }
        lower = F.maximum(lower, lowerSquared);
        upper = F.maximum(upper, upperSquared);
      }
      if (F.compare(lower, upper) === 0) return F.sqrt(lower, 0);
      const L: number = F.sqrt(lower, -1);
      const U: number = F.sqrt(upper, 1);
      if (!Number.isFinite(U)) return undefined;
      const estimate: number = F.sqrt(lower, 0);
      const floor: F.IMotionKeyFraction = F.from(L);
      const rounded: F.IMotionKeyFraction = F.from(estimate);
      const tolerance: F.IMotionKeyFraction = F.maximum(
        F.scale(floor, 1n, 1n << 40n),
        F.from(Number.MIN_VALUE),
      );
      return F.compare(
        F.maximum(F.subtract(rounded, floor), F.subtract(F.from(U), rounded)),
        tolerance,
      ) <= 0
        ? estimate
        : undefined;
    },
  );
}

function square(value: F.IMotionKeyFraction): F.IMotionKeyFraction {
  return F.multiply(value, value);
}

function normSquared(values: readonly F.IMotionKeyFraction[]): F.IMotionKeyFraction {
  return values.reduce(
    (sum: F.IMotionKeyFraction, value: F.IMotionKeyFraction): F.IMotionKeyFraction =>
      F.add(sum, square(value)),
    F.zero,
  );
}
