import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  AutoMovieResolvedNumbers,
  IAutoMovieStagedCurve,
  IAutoMovieStagingPaceDamped,
  IAutoMovieStagingPaceEven,
  IAutoMovieStagingPaceFastest,
} from "@automovie/interface";

import { AutoMovieKinematicsPathTiming } from "../../services/AutoMovieKinematicsPathTiming";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import { stagedFinding } from "../staged-motion/stagedFinding";
import type { IBaseTrack } from "./IBaseTrack";
import type { IBaseUse } from "./IBaseUse";
import type { ICurveKnot } from "./ICurveKnot";
import type { IKeyWay } from "./IKeyWay";
import type { IPacedWay } from "./IPacedWay";
import type { IPassSpeeds } from "./IPassSpeeds";
import { alongOf } from "./alongOf";
import { brakeKnots } from "./brakeKnots";
import { chainCurves } from "./chainCurves";
import { fadeRate } from "./fadeRate";
import { fadeVariation } from "./fadeVariation";
import { fitCurve } from "./fitCurve";
import { keyWay } from "./keyWay";
import { knotCurve } from "./knotCurve";
import { lengthOf } from "./lengthOf";
import { openFit } from "./openFit";
import { passSpeeds } from "./passSpeeds";
import { pieceVariation } from "./pieceVariation";
import { readKnot } from "./readKnot";

type IPace = AutoMovieResolvedNumbers<IAutoMovieStagingPaceEven | IAutoMovieStagingPaceFastest | IAutoMovieStagingPaceDamped>;

const SERVICE: string = "AutoMovieKinematicsBaseLaying.lay";

/**
 * Radians of the damped law that one cubic takes behind its approach. A cubic keeps the
 * order of its two ends where neither slope is above three times the mean one, and over
 * two radians the greater slope stays below 2.8 of it.
 */
const TURN: number = 2;

/** Radians behind which nothing is left of a damped rate but its rounding. */
const OVER: number = 32;

/** Share of a rate that is the rounding of its parts. */
const ROUNDING: number = AutoMovieGeometryMath.pow(2, -40);

/**
 * Join keys by straight ways on which the time runs by an even, a fastest or a damped pace.
 *
 * Each way from one key to the next is a movement of its own. It begins with the speed that
 * is there and ends with the rate that its key states. Where a key states none, the way goes on
 * through it at the speed that both ways beside it give, and rests where it turns back and at the last
 * key. The time on it is found where that of a path is found. What the speed at the begin has beside the way runs out:
 * over the ramp of an even pace, and by the law of a damped one, for which a speed only adds.
 * A fastest pace cannot carry it beside its limits, so what goes the other way first brakes.
 *
 * Where the limits and the time of a way do not go together, the time stays and the limits
 * give way, which is told.
 *
 * @param from Rate that is there at the first key. It counts where that key states none.
 * @returns `null` when the pace cannot lead from key to key, which is told.
 */
export function timedWay(
  { kind, limits, tolerance, time, instants = [] }: Pick<IBaseTrack, "kind" | "limits" | "tolerance" | "time" | "instants">,
  { name, keys }: Pick<IBaseUse, "name" | "keys">,
  pace: IPace,
  from: readonly number[],
  findings: StagedFinding[],
): IPacedWay | null {
  const [first, ...rest]: readonly IBaseUse["keys"][number][] = keys;
  const { speeds, ways }: IPassSpeeds = passSpeeds(
    { kind, limits, tolerance, time },
    keys,
    pace,
    from,
  );
  const strips: IAutoMovieStagedCurve[] = [];
  const zeros: readonly number[] = first!.value.map((): number => 0);
  let state: ICurveKnot = {
    second: first!.second,
    value: first!.value,
    rate: first!.rate ?? from,
  };
  let last: number | null = null;
  const refuse = (
    kindOf: "conflict" | "missing" | "missed",
    value: number,
    expected: string,
    reason: string,
    fix: string,
  ): null => {
    findings.push(
      stagedFinding(SERVICE, {
        kind: kindOf,
        value,
        expected,
        reason: `${name} ${reason}`,
        fix,
      }),
    );
    return null;
  };

  for (const [index, key] of rest.entries()) {
    const prepared = ways !== null && state.value === keys[index]!.value
      ? ways[index]
      : undefined;
    let way: IKeyWay = prepared !== undefined
      ? prepared.way
      : keyWay(kind, state.value, key.value);
    const begins: readonly number[] = prepared !== undefined
      ? prepared.begin
      : way.read(0).slope;
    let preparedEnd: readonly number[] | null = prepared !== undefined
      ? prepared.end
      : null;
    let start: number = alongOf(state.rate, begins);
    const positiveStart: number = Math.max(0, start);
    let beside: readonly number[] = state.rate.map(
      (rate: number, c: number): number => rate - positiveStart * begins[c]!,
    );
    if (lengthOf(beside) <= ROUNDING * lengthOf(state.rate)) beside = zeros;
    if (pace.type === "fastest") {
      const braking: number = Math.min(
        limits.acceleration ?? Infinity,
        pace.braking ?? pace.acceleration ?? Infinity,
      );
      const gain: number = Math.min(
        limits.acceleration ?? Infinity,
        pace.acceleration ?? Infinity,
      );
      if (gain === Infinity || braking === Infinity)
        return refuse("missing", state.second, "A greatest acceleration in the pace or in the rig", "goes as fast as the limits allow, and nothing limits its acceleration, so its speed would jump.", "State the acceleration of the pace.");
      const sideways: number = lengthOf(
        state.rate.map(
          (rate: number, c: number): number => rate - start * begins[c]!,
        ),
      );
      if (way.size > 0 && sideways * (key.second - state.second) > tolerance)
        return refuse("conflict", state.second, "A speed along the way to the next key, or none", `goes straight to its key at ${key.second} s as fast as it can, and at ${state.second} s it comes with a speed beside that way.`, "Give the base a ramp, bring the movement before it to rest, or state another pace.");
      if (start < 0 || (way.size === 0 && lengthOf(state.rate) > 0)) {
        const knots: readonly ICurveKnot[] = brakeKnots(state, {
          speed: speedOf(kind, state.rate),
          braking,
          jerk: pace.jerk ?? Infinity,
        });
        const stands: ICurveKnot = knots.at(-1)!;
        if (stands.second >= key.second)
          return refuse("missed", key.second, `A key later than ${stands.second} s`, `goes the other way at ${state.second} s and rests only at ${stands.second} s, behind its key at ${key.second} s.`, "State a later key, a lower speed before it or greater limits.");
        strips.push(knotCurve(kind, knots));
        [state, start, beside] = [stands, 0, zeros];
        way = keyWay(kind, state.value, key.value);
        preparedEnd = null;
      }
    }

    const seconds: number = key.second - state.second;
    const ends: readonly number[] = preparedEnd ?? way.read(1).slope;
    const end: number = key.rate !== null
      ? alongOf(key.rate, ends)
      : way.size === 0
        ? 0
        : speeds[index + 1]! / way.size;
    if (
      end < 0 ||
      (way.size === 0 &&
      key.rate !== null &&
      lengthOf(key.rate) > 0)
    )
      return refuse("conflict", key.rate![0]!, "A rate along the way that leads to its key", `reaches its key at ${key.second} s and states a rate there that leads another way.`, `State a keyed pace, or another rate at ${key.second} s.`);
    last = seconds;
    const moving: boolean = lengthOf(beside) > 0;
    if (way.size === 0 && !moving) {
      strips.push(
        knotCurve(kind, [
          { ...state, rate: zeros },
          { second: key.second, value: key.value, rate: zeros },
        ]),
      );
      state = { second: key.second, value: key.value, rate: zeros };
      continue;
    }
    if (pace.type === "even" && pace.ramp === 0 && moving)
      return refuse("conflict", 0, "A ramp above 0 seconds", `has one even speed from ${state.second} s on, and another one is there.`, "State the seconds of the ramp.");

    const timed = AutoMovieKinematicsPathTiming.time({
      along: pace.type !== "fastest"
        ? []
        : [
            {
              curve: {
                kind: "scalar",
                width: 1,
                times: Float64Array.of(0, 1),
                coefficients: Float64Array.of(0, way.size, 0, 0),
              },
              speed: limits.speed,
              acceleration: limits.acceleration,
              braking: limits.acceleration,
              jerk: null,
              limit: null,
            },
          ],
      pace,
      start: Math.max(0, start),
      end,
      duration: seconds,
      marks: [],
      rests: [],
      tolerance: time,
    });
    for (
      const one of
      [...(timed.success ? [] : timed.errors), ...(timed.warnings ?? [])]
    )
      findings.push({ ...one, reason: `${name}, from ${state.second} to ${key.second} s: ${one.reason}` });
    if (timed.value === null) return null;
    const { progress } = timed.value;

    const begin: ICurveKnot = state;
    const arrives: ICurveKnot = {
      second: key.second,
      value: key.value,
      rate: ends.map((slope: number): number => end * slope),
    };
    const fades: number = pace.type === "even"
      ? Math.min(pace.ramp, seconds)
      : seconds;
    const fade = (after: number): readonly [way: number, rate: number] => {
      if (pace.type === "damped") {
        const turn: number = 2 * Math.PI * pace.frequency * after;
        const left: number = AutoMovieGeometryMath.exp(-turn);
        return [after * left, (1 - turn) * left];
      }
      const [gone, slows]: readonly [number, number] = fadeRate(after / fades);
      return [fades * gone, slows];
    };
    // What the rate goes beside the way, which the way itself has to take back.
    const [whole]: readonly [number, number] = fade(seconds);
    const read = (second: number, side: AutoMovieCompilerSide): ICurveKnot => {
      if (second >= key.second) return arrives;
      const after: number = second - begin.second;
      const { value: [share], rate: [speed] }: ICurveKnot = readKnot(
        progress,
        after,
        side,
      );
      const { value, slope } = way.read(share!);
      if (!moving)
        return { second, value, rate: slope.map((
        one: number,
      ): number => one * speed!) };
      const [gone, slows]: readonly [number, number] = fade(after);
      return {
        second,
        value: value.map(
          (one: number, c: number): number => one + beside[c]! * (gone - whole * share!),
        ),
        rate: slope.map(
          (one: number, c: number): number => one * speed! + beside[c]! * (slows - whole * speed!),
        ),
      };
    };
    const reach: number = lengthOf(beside);
    const pulls: number | null = pace.type === "damped" ? 2 * Math.PI * pace.frequency : null;
    /** The way follows its share, and what goes beside it takes the same share back. */
    const rates = (from: number, to: number): Float64Array => {
      const [since, until]: readonly [number, number] = [from - begin.second, to - begin.second];
      const share: Float64Array = pieceVariation(progress, since, until);
      const along: Float64Array = way.rates(share);
      if (!moving) return along;
      const gone: Float64Array = fadeVariation({ pull: pulls, fades }, since, until);
      return along.map(
        (rate: number, order: number): number =>
          rate + reach * (gone[order]! + Math.abs(whole) * share[order]!),
      );
    };
    const breaks: number[] = moving && pace.type === "even"
      ? [fades / 2, fades]
      : [];
    if (moving && pace.type === "damped") {
      // The way waits at its end while the rate beside it still runs out, and may not pass that end.
      const pull: number = 2 * Math.PI * pace.frequency;
      for (
        let after: number = progress.times.at(-2)! +
        TURN / pull;
        after + time < Math.min(seconds, OVER / pull);
        after += TURN / pull
      )
        breaks.push(after);
    }
    // Along a line the time is the only thing that bends, and it is made of cubics itself.
    const isFitted: boolean = kind === "attitude" || (moving && pace.type === "damped");
    const inner: number[] = [
      ...[...progress.times.subarray(1, -1), ...breaks].map((after: number): number => begin.second + after),
      ...(isFitted ? instants : []),
    ]
      .filter((second: number): boolean => second > begin.second && second < key.second)
      .sort((a: number, b: number): number => a - b);
    const knots: readonly number[] = [
      begin.second,
      ...inner.filter((second: number, index: number): boolean => second !== inner[index - 1]),
      key.second,
    ];
    const curve: IAutoMovieStagedCurve | string =
      isFitted
        ? fitCurve(kind, read, knots, tolerance, time, false, {
            rates,
            open: (from: number, to: number): void => {
              findings.push(openFit(name, tolerance, from, to));
            },
          })
        : knotCurve(
            kind,
            knots.map((second: number): ICurveKnot => read(second, "right")),
          );
    if (typeof curve === "string")
      return refuse("conflict", state.second, "A movement that cubics can follow", `cannot be written: ${curve}`, "State a later key or a greater tolerance.");
    strips.push(curve);
    state = arrives;
  }
  return {
    way: strips.length > 0 ? chainCurves(strips) : null,
    end: state,
    last,
  };
}

/** Metres, degrees or units that a rate goes per second. */
function speedOf(
  kind: IAutoMovieStagedCurve["kind"],
  rate: readonly number[],
): number {
  const length: number = lengthOf(rate);
  return kind === "attitude"
    ? AutoMovieGeometryMath.degrees(2 * length)
    : length;
}
