import { AutoMovieGeometryMath, AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { AutoMovieCompilerSide, IAutoMovieVector3 as Vector } from "@automovie/interface";

import type { IMassCourse } from "./IMassCourse";
import type { IMassLaid } from "./IMassLaid";
import type { IMassLed } from "./IMassLed";
import type { IMassPoint } from "./IMassPoint";
import type { IMassStretch } from "./IMassStretch";
import type { IMassWorld } from "./IMassWorld";

/** Seconds, as a part of an eased time, over which the change of a rate is read. */
const BESIDE: number = AutoMovieGeometryMath.pow(2, -12);

/**
 * Way, rate and acceleration that a unit of acceleration at the edge adds at the begin of each fifth of a unit of time behind it, and at its end.
 *
 * The acceleration goes straight between them, so cubics write it as it is and it jumps nowhere. Way and rate are nothing
 * at both ends. Of all such ways with these pieces this one adds the least behind the edge, a third in either direction.
 */
const ADDED: readonly (readonly [way: number, rate: number, change: number])[] = [
  [0, 0, 1], [1 / 90, 1 / 15, -1 / 3], [4 / 225, 0, -1 / 3], [11 / 900, -1 / 20, -1 / 6], [1 / 450, -1 / 30, 1 / 3], [0, 0, 0],
];

/** Pieces of an eased time. */
const PIECES: number = ADDED.length - 1;

/** Part of the speed of a landing below which the mass counts as at rest. */
const STILL: number = 1e-6;

/** The greatest way among them, where its rate is nothing. */
const FARTHEST: number = 4 / 225;

/**
 * Let the load on the contacts set in from nothing at a landing and run out to nothing at a leave.
 *
 * A contact bears nothing at the second at which it begins to touch or lets go, so the mass has the
 * acceleration of its flight on both sides of such an edge. The cubics between the keys know nothing of that, and
 * the hardest push of a leap would come at its last moment, where the legs are nearly straight and can give
 * the least. What the acceleration at the edge lacks is added over the time in which the weight gives the mass its
 * speed there, or up to the next place that is wanted. It leaves the place and the rate at both ends of that time.
 *
 * A contact without a joint to the root stops the mass itself, so nothing is eased there, nor where a push, a mass
 * that joins or a hold acts at the edge.
 *
 * A mass that leans over its load is not eased aside. Its lean has to follow the force that is left, or the load
 * leaves its place: what is taken off evenly would press where the load is at the edge, and the rest
 * as far beyond on the other side.
 *
 * @param leads What contacts without a joint to the root settle, by stretch.
 * @param leans Whether the level way over a stretch follows its load, by stretch.
 *
 * @reference A. W. Winkler, C. D. Bellicoso, M. Hutter, J. Buchli, "Gait and Trajectory Optimization for Legged Systems Through Phase-Based End-Effector Parameterization", IEEE Robotics and Automation Letters 3(3), 2018, https://doi.org/10.1109/LRA.2018.2798285: the force of a foot is a smooth curve over its stance and is zero at both ends of it. Departure: nothing is optimized, one force of straight pieces at each end corrects a way that is known.
 */
export function easeLoads(
  { stretches, wants, base }: Pick<IMassCourse, "stretches" | "wants" | "base">,
  { fall, near, tolerance }: Pick<IMassWorld, "fall" | "near" | "tolerance">,
  leads: readonly (readonly IMassLed[])[],
  { seconds, read }: Pick<IMassLaid, "seconds" | "read">,
  leans: readonly boolean[],
): Pick<IMassLaid, "seconds" | "read"> {
  if (base || !(fall > 0)) return { seconds, read };
  const isBorne = (index: number): boolean => {
    const one: IMassStretch | undefined = stretches[index];
    return one !== undefined && one.law === "borne" && one.source.contacts.length > 0 && one.holders.length === 0 && leads[index]!.length === 0;
  };
  /** Whether the movement goes on from the stretch before without a jump of its rate. */
  const goesOn = (index: number): boolean => stretches[index]!.pushes.length === 0 && stretches[index]!.joins.length === 0;

  const eased: readonly IEased[] = stretches.flatMap(({ law, begin, end }, index): readonly IEased[] =>
    (law !== "free"
      ? []
      : [
          ...(isBorne(index - 1) && goesOn(index) ? ease(index - 1, begin, -1, end - begin) : []),
          ...(isBorne(index + 1) && goesOn(index + 1) ? ease(index + 1, end, 1, end - begin) : []),
        ]),
  );
  if (eased.length === 0) return { seconds, read };
  return {
    seconds: [
      ...seconds,
      ...eased.flatMap(({ edge, sign, length }) => Array.from({ length: PIECES }, (_, index) => edge + (sign * length * (index + 1)) / PIECES)),
    ],
    read: (second, side) => {
      let { place, rate }: IMassPoint = read(second, side);
      for (const { edge, sign, length, lack } of eased) {
        const v: number = (sign * (second - edge)) / length;
        if (v <= 0 || v >= 1) continue;
        const [way, pace]: readonly [number, number] = addedAt(v);
        place = V.addScaled(place, lack, length * length * way);
        rate = V.addScaled(rate, lack, sign * length * pace);
      }
      return { place, rate };
    },
  };

  /**
   * What is added on one side of an edge.
   *
   * @param index The stretch that bears the mass there.
   * @param sign Whether it lies behind the edge or before it.
   * @param flight Seconds of the flight on the other side.
   */
  function ease(index: number, edge: number, sign: 1 | -1, flight: number): readonly IEased[] {
    const [borne, free]: readonly AutoMovieCompilerSide[] = sign > 0 ? ["right", "left"] : ["left", "right"];
    const { rate }: IMassPoint = read(edge, borne!);
    const length: number = Math.min(Math.abs(rate.y) / fall, roomFrom(index, edge, sign), sign > 0 ? stopBehind(edge, Math.abs(rate.y)) / 2 : Infinity);
    if (!(length > near)) return [];
    const changeOver = (span: number, side: AutoMovieCompilerSide): Vector =>
      V.scale(V.subtract(read(edge + span, side).rate, read(edge, side).rate), 1 / span);
    const { x, y, z }: Vector = V.subtract(
      changeOver(-sign * BESIDE * flight, free!),
      changeOver(sign * BESIDE * length, borne!),
    );
    const lack: Vector = leans[index] ? { x: 0, y, z: 0 } : { x, y, z };
    // A load that is less than nothing at the edge is no push, and nobody sees what stays within the tolerance.
    return lack.y >= 0 || V.length(lack) * length * length * FARTHEST <= tolerance
      ? []
      : [{ edge, sign, length, lack }];
  }

  /**
   * Seconds from a landing until the mass sinks no farther, wherever the keys lie. Its legs may be folded
   * all the way there, and in the first half of that time it still has the room to sink a little more.
   */
  function stopBehind(edge: number, speed: number): number {
    const sinks = (second: number): boolean => read(second, "left").rate.y < -STILL * speed;
    const keys: readonly number[] = [...seconds, ...stretches.map(({ end }) => end)]
      .filter((second) => second > edge + near).sort((a, b) => a - b);
    const index: number = keys.findIndex((second) => !sinks(second));
    if (index < 0) return Infinity;
    let [from, to]: readonly number[] = [keys[index - 1] ?? edge, keys[index]!];
    while (to! - from! > near) {
      const middle: number = (from! + to!) / 2;
      if (sinks(middle)) from = middle;
      else to = middle;
    }
    return to! - edge;
  }

  /** Seconds from an edge to the next place that is wanted, or to where something else decides the movement. */
  function roomFrom(index: number, edge: number, sign: 1 | -1): number {
    let last: number = index;
    while (isBorne(last + sign) && goesOn(Math.max(last, last + sign))) last += sign;
    const until: number = sign > 0 ? stretches[last]!.end : stretches[last]!.begin;
    return Math.min(
      sign * (until - edge),
      ...wants.map(({ second }) => sign * (second - edge)).filter((room) => room > near),
    );
  }
}

/**
 * Way and rate that a unit of acceleration at the edge adds at a part of a unit of time behind it, below 1.
 *
 * They lie on the cubics that are written, so whoever reads the force that lifts the mass reads the one that is played.
 */
function addedAt(v: number): readonly [way: number, rate: number] {
  const piece: number = Math.min(PIECES - 1, Math.floor(v * PIECES));
  const [[way, rate, change], [, , next]] = [ADDED[piece]!, ADDED[piece + 1]!];
  const [t, bend]: readonly [number, number] = [v - piece / PIECES, (next - change) * PIECES];
  return [way + t * (rate + t * (change / 2 + (t * bend) / 6)), rate + t * (change + (t * bend) / 2)];
}

/** What is added beside one edge of a flight. */
interface IEased {
  /** The second at which the contacts begin or end to bear. */
  readonly edge: number;

  /** Whether the eased time lies behind the edge or before it. */
  readonly sign: 1 | -1;

  /** Its seconds. */
  readonly length: number;

  /** The acceleration of the flight less the one that the way has at the edge, metres per second squared. */
  readonly lack: Vector;
}
