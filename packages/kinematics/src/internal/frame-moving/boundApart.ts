import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";

import { boundGap } from "../curve-writing/boundGap";
import { chordRest } from "../curve-writing/chordRest";
import { speedRest } from "../curve-writing/speedRest";
import type { IFrameRates } from "../least-work/IFrameRates";
import type { IMoving } from "./IMoving";
import { turnGap } from "./turnGap";

/** How far two moving frames come apart over a span. */
interface IApart {
  /** The greatest distance of their origins, metres. */
  readonly place: number;

  /** The greatest difference of their turns, as {@link turnGap} measures it. */
  readonly turn: number;

  /** The same at both ends of the span, where it was read. */
  readonly ends: readonly { readonly place: number; readonly turn: number }[];
}

/**
 * Bound how far two frames come apart anywhere in a span at whose ends both were read.
 *
 * Take the tightest bound from travel to the nearer end, chord error from both accelerations
 * and cubic error from the endpoint rates and both fourth derivatives. A third derivative
 * also bounds how far the velocity error can leave its chord, even without fourth derivatives.
 * The turns are compared
 * as matrices, so a frame may turn as far as it likes. The rate of their difference is
 * `[w1 - w2] R1 + [w2] (R1 - R2)`, so its size is at most that of the difference of the turning speeds and of
 * the turning speed times the difference of the turns.
 *
 * @param one The first frame at the begin and at the end.
 * @param other The second one there. Without endpoint velocities only the travel and chord bounds apply.
 * @param rates Bounds of both frames over the span, which holds no knot of either.
 */
export function boundApart(
  one: readonly [IMoving, IMoving],
  other: readonly [ITarget, ITarget],
  rates: readonly [IFrameRates, IFrameRates],
  span: number,
): IApart {
  const read = (index: 0 | 1): IEnd => {
    const a: IMoving = one[index];
    const b = other[index];
    const turn: number = turnGap(AutoMovieGeometryQuaternion.angle(a.at.rotation, b.at.rotation));
    const place = AutoMovieGeometryVector3.distance(a.at.position, b.at.position);
    if (b.velocity === null) return { place, turn, moves: Infinity, turns: Infinity };
    const spin: number = Math.min(
      AutoMovieGeometryVector3.length(a.velocity.angular),
      AutoMovieGeometryVector3.length(b.velocity.angular),
    );
    return {
      place,
      turn,
      moves: AutoMovieGeometryVector3.distance(a.velocity.linear, b.velocity.linear),
      turns: AutoMovieGeometryMath.radians(
        AutoMovieGeometryVector3.distance(a.velocity.angular, b.velocity.angular) + spin * turn,
      ),
    };
  };
  const start: IEnd = read(0);
  const end: IEnd = read(1);
  const [first, second] = rates;
  const bound = (kind: "place" | "turn", drift: "moves" | "turns"): number => {
    const misses = [start[kind], end[kind]] as const;
    const a = first[kind], b = second[kind];
    const rest: number = Math.min(chordRest(a[2]! + b[2]!, span), speedRest(a[1]! + b[1]!, span));
    const near: number = Math.max(...misses) + rest;
    if (!Number.isFinite(start[drift]) || !Number.isFinite(end[drift])) return near;
    const hermite = boundGap(misses, [start[drift], end[drift]], a[4]! + b[4]!, span);
    const best = Number.isFinite(hermite) ? Math.min(near, hermite) : near;
    const jerk = a[3]! + b[3]!;
    if (!Number.isFinite(jerk) || best <= Math.max(...misses)) return best;
    const speed = Math.max(start[drift], end[drift]) + chordRest(jerk, span);
    return Math.min(best, Math.max(...misses) + speedRest(speed, span));
  };
  return {
    place: bound("place", "moves"),
    turn: bound("turn", "turns"),
    ends: [start, end],
  };
}

/** A target may supply bounds over the span without a velocity at the reading. */
interface ITarget {
  readonly at: IMoving["at"];
  readonly velocity: IMoving["velocity"] | null;
}

/** Difference of two frames at one second. */
interface IEnd {
  readonly place: number;
  readonly turn: number;

  /** Size of the rate of their distance vector, metres per second. */
  readonly moves: number;

  /** Greatest size of the rate of the difference of their turns, per second. */
  readonly turns: number;
}
