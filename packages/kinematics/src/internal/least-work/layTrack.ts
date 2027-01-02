import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import { coverTime } from "../curve-writing/coverTime";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import { stagedFinding } from "../staged-motion/stagedFinding";
import type { IBaseTrack } from "./IBaseTrack";
import type { IBaseUse } from "./IBaseUse";
import type { ICurveKnot } from "./ICurveKnot";
import type { ICurveStretch } from "./ICurveStretch";
import type { IKeyedCurves } from "./IKeyedCurves";
import type { IPacedWay } from "./IPacedWay";
import type { IPlaceState } from "./IPlaceState";
import { SHORTER } from "./SHORTER";
import { addCurves } from "./addCurves";
import { carryKnot } from "./carryKnot";
import { carryVariation } from "./carryVariation";
import { chainCurves } from "./chainCurves";
import { curveStretch } from "./curveStretch";
import { curveVariation } from "./curveVariation";
import { cutSeconds } from "./cutSeconds";
import { fitCurve } from "./fitCurve";
import { foldCurve } from "./foldCurve";
import { joinUses } from "./joinUses";
import { knotCurve } from "./knotCurve";
import { lengthOf } from "./lengthOf";
import { openFit } from "./openFit";
import { pacedWay } from "./pacedWay";
import { partUses } from "./partUses";
import { placeSeenFrom } from "./placeSeenFrom";
import { readKnot } from "./readKnot";
import { runOut } from "./runOut";

/** The axes in which a track is laid, as one place among others. */
const STANDING: IPlaceState = {
  at: {
    position: { x: 0, y: 0, z: 0 },
    rotation: AutoMovieGeometryQuaternion.identity(),
  },
  velocity: { linear: { x: 0, y: 0, z: 0 }, angular: { x: 0, y: 0, z: 0 } },
};

/**
 * Lay one coordinate, or the place or the attitude of a root, through all its bases.
 *
 * Its state goes from each base to the next one. What the state and a base differ in, in
 * value and rate, runs out in one cubic beside the base: over its ramp, or up to its next
 * key without one. Between two bases the coordinate comes to rest and keeps its value.
 *
 * A base in a frame that moves is laid in that frame, with the state seen from there, and
 * is then written in the axes of the track.
 *
 * What contradicts the state or another base is told, and is played as it is stated. A base
 * whose frame cannot be followed is left out, and the state goes on.
 *
 * @param findings What is told is added here.
 * @returns Its curve, or its value when it never moves. `null` when nothing states one.
 */
export function layTrack(
  track: IBaseTrack,
  findings: StagedFinding[],
  curves?: IKeyedCurves,
): IAutoMovieStagedCurve | Float64Array | null {
  const { kind, life, limits, tolerance } = track;
  const uses: readonly IBaseUse[] = joinUses(
    partUses(track.name, track.uses, findings),
  );
  const parts: IAutoMovieStagedCurve[] = [];
  let state: ICurveKnot | null =
    track.value === null
      ? null
      : {
          second: life.start,
          value: track.value,
          rate: track.rate ?? track.value.map(zero),
        };
  // What the coordinate goes on doing by itself from `state` on, or `null` when it rests.
  let going: IAutoMovieStagedCurve | null = goOn(
    kind,
    state,
    limits.acceleration,
    (uses[0]?.interval.start ?? life.end) - life.start,
  );

  for (const [index, use] of uses.entries()) {
    const next: IBaseUse | undefined = uses[index + 1];
    const start: number = Math.max(life.start, use.interval.start);
    const until: number = Math.min(
      life.end,
      use.interval.end,
      next?.interval.start ?? Infinity,
    );
    if (until <= start) continue;

    if (going !== null && state !== null && start > state.second) {
      parts.push(coverTime(going, { start: state.second, end: start }));
      state = readKnot(going, start, "left");
    }
    const frame: IPlaceState | string = use.in === null
      ? STANDING
      : use.in.read(start, "right");
    if (typeof frame === "string") {
      findings.push(lostFrame(track, use, start, frame));
      continue;
    }
    const opens: boolean = start === life.start && track.open;
    const seen: ICurveKnot | null = state === null || use.in === null
      ? state
      : carryKnot(kind, placeSeenFrom(frame, STANDING), state);
    // A rate that nobody stated begins with the base, so there the root goes along with the frame.
    const there: ICurveKnot | null = seen !== null && use.in !== null && opens
      ? { ...seen, rate: seen.rate.map(zero) }
      : seen;
    const turned: IBaseUse = kind === "attitude" && there !== null
      ? turnUse(use, there)
      : use;
    const { way: moves, end, last }: IPacedWay = pacedWay(
      track,
      turned,
      // A base that takes over by a ramp keeps its own form, and the ramp takes up the rate that is there.
      there === null || use.ramp > 0 ? use.keys[0]!.value.map(zero) : there.rate,
      findings,
      curves,
    );
    const tail: IAutoMovieStagedCurve | null = goOn(
      kind,
      end,
      limits.acceleration,
      last ?? until - end.second,
    );
    const strips: IAutoMovieStagedCurve[] = [moves, tail].filter(
      (strip: IAutoMovieStagedCurve | null): boolean => strip !== null,
    ) as IAutoMovieStagedCurve[];
    if (strips.length === 0)
      strips.push(knotCurve(kind, [{ ...end, second: start }, { ...end, second: until }]));
    const way: IAutoMovieStagedCurve = chainCurves(strips);

    const own: ICurveKnot = readKnot(way, start, "right");
    // A value or a rate that nobody stated before begins with the base.
    const held: readonly number[] = there === null ? own.value : there.value;
    const speed: readonly number[] = opens
      ? own.rate
      : there === null
        ? own.value.map(zero)
        : there.rate;
    const apart: number[] = held.map(
      (value: number, c: number): number => value - own.value[c]!,
    );
    const faster: number[] = speed.map(
      (rate: number, c: number): number => rate - own.rate[c]!,
    );
    const jumps: boolean = use.ramp === 0 && lengthOf(apart) > tolerance;
    // That a base which gave way to another one jumps where it goes on is told with the reason.
    if (jumps && !use.yields)
      findings.push(jumpFinding(track, use, start, held, own.value));
    let played: IAutoMovieStagedCurve = way;
    let differs: boolean = false;
    if (!jumps) {
      for (let c: number = 0; c < apart.length; ++c) {
        if (apart[c] !== 0 || faster[c] !== 0) {
          differs = true;
          break;
        }
      }
    }
    if (differs) {
      const key: number = use.keys.find(({ second }): boolean => second > start)?.second ??
        use.interval.end;
      const ends: number = use.ramp > 0 ? start + use.ramp : key;
      played = addCurves(
        way,
        knotCurve(kind, [
          { second: start, value: apart, rate: faster },
          { second: ends, value: apart.map(zero), rate: apart.map(zero) },
        ]),
      );
    }
    const carried: IAutoMovieStagedCurve | string = carryUse(
      track,
      use,
      played,
      start,
      until,
      findings,
    );
    if (typeof carried === "string") {
      findings.push(lostFrame(track, use, start, carried));
      continue;
    }
    // Before its first piece a curve has the value of that piece, so what stands before a jump is written.
    if (jumps && parts.length === 0 && state !== null && start > state.second)
      parts.push(knotCurve(kind, [{ ...state, rate: state.rate.map(zero) }, { second: start, value: state.value, rate: state.rate.map(zero) }]));
    parts.push(carried);
    state = readKnot(carried, until, carried.terminal ? "right" : "left");
    // Behind its last key a base has come to rest or is about to. Before it, it is cut. A
    // frame lets go of what was stated in it.
    going =
      use.in === null && until >= end.second ? played : goOn(kind, state, limits.acceleration, last ?? until - start);
  }
  if (going !== null && state !== null && life.end > state.second)
    parts.push(coverTime(going, { start: state.second, end: life.end }));
  return parts.length > 0
    ? foldCurve(chainCurves(parts))
    : state === null
      ? null
      : Float64Array.from(state.value);
}

function zero(): number {
  return 0;
}

/** Write what a base does between two seconds in the axes of its track, or say why it cannot be. */
function carryUse(
  { kind, name, tolerance, time, instants = [] }: IBaseTrack,
  use: IBaseUse,
  played: IAutoMovieStagedCurve,
  start: number,
  until: number,
  findings: StagedFinding[],
): IAutoMovieStagedCurve | string {
  const { in: frame }: IBaseUse = use;
  if (frame === null) return coverTime(played, { start, end: until });
  const read = (
    second: number,
    side: AutoMovieCompilerSide,
  ): ICurveKnot | string => {
    const place: IPlaceState | string = frame.read(second, side);
    return typeof place === "string"
      ? place
      : carryKnot(kind, place, readKnot(played, second, side));
  };
  return fitCurve(
    kind,
    read,
    cutSeconds([played], { start, end: until }, [...frame.knots, ...instants]),
    tolerance,
    time,
    false,
    {
      rates: (from: number, to: number): Float64Array | null => {
        const own: ICurveStretch | null = curveStretch(played, { start: from, end: to });
        return own === null
          ? SHORTER
          : carryVariation(kind, frame.rates(from, to), curveVariation(own));
      },
      open: (from: number, to: number): void => {
        findings.push(openFit(name, tolerance, from, to));
      },
    },
  );
}

/** Let what still moves come to rest, within the acceleration of the rig or else over `seconds`. */
function goOn(
  kind: IAutoMovieStagedCurve["kind"],
  state: ICurveKnot | null,
  acceleration: number | null,
  seconds: number,
): IAutoMovieStagedCurve | null {
  if (state === null) return null;
  const speed: number = lengthOf(state.rate);
  if (speed === 0) return null;
  const time: number = acceleration === null
    ? seconds
    : (2 * speed) / acceleration;
  return time > 0 ? runOut(kind, state, time) : null;
}

/** Take the side of the four numbers on which the way from what is there is the shorter one. */
function turnUse(use: IBaseUse, { value }: ICurveKnot): IBaseUse {
  const first: readonly number[] = use.keys[0]!.value;
  if (
    value.reduce((sum: number, part: number, c: number): number => sum + part * first[c]!, 0) >=
    0
  )
    return use;
  return {
    ...use,
    keys: use.keys.map((key) => ({
      second: key.second,
      value: key.value.map((part: number): number => -part),
      rate: key.rate === null
        ? null
        : key.rate.map((part: number): number => -part),
    })),
  };
}

function lostFrame(
  track: IBaseTrack,
  use: IBaseUse,
  second: number,
  reason: string,
): StagedFinding {
  return stagedFinding("AutoMovieKinematicsBaseLaying.lay", {
    kind: "unsupported",
    value: `${second} s`,
    expected: "A frame that the bases and the ways of other bodies place while the base lasts",
    reason: `${use.name} states ${track.name} from ${second} s on in a frame that cannot be followed, so it is left out. ${reason}`,
    fix: "State the root in a frame that a base, a way or the world places, or keep the body of that frame fixed.",
  });
}

function jumpFinding(
  track: IBaseTrack,
  use: IBaseUse,
  second: number,
  before: readonly number[],
  after: readonly number[],
): StagedFinding {
  return stagedFinding("AutoMovieKinematicsBaseLaying.lay", {
    kind: "conflict",
    value: after.join(", "),
    expected: `${before.join(", ")} within ${track.tolerance}, which ${track.name} has at ${second} s`,
    reason: `${use.name} begins with ${after.join(", ")} for ${track.name} at ${second} s, where it is ${before.join(", ")}. It jumps there.`,
    fix: `Give ${use.name} a ramp, or begin it with the value that is there.`,
  });
}
