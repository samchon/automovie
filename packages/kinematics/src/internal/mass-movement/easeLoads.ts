import {
  AutoMovieGeometryMath,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieVector3,
} from "@automovie/interface";

import { BORNE } from "./BORNE";
import type { IMassCourse } from "./IMassCourse";
import type { IMassLaid } from "./IMassLaid";
import type { IMassLed } from "./IMassLed";
import type { IMassPoint } from "./IMassPoint";
import type { IMassStretch } from "./IMassStretch";
import type { IMassTrack } from "./IMassTrack";
import type { IMassWorld } from "./IMassWorld";
import { readInnerRate } from "./readInnerRate";
import { sortSeconds } from "./sortSeconds";

/** Seconds, as a part of an eased time, over which the change of a rate is read. */
const BESIDE: number = AutoMovieGeometryMath.pow(2, -12);

/**
 * Way, rate and acceleration that a unit of acceleration at the edge adds at the begin of each fifth of a unit of time behind it, and at its end.
 *
 * The acceleration goes straight between them, so cubics write it as it is and it jumps nowhere. Way and rate are nothing
 * at both ends. Of all such ways with these pieces this one adds the least behind the edge, a third in either direction.
 */
const ADDED: readonly (readonly [way: number, rate: number, change: number])[] = [
  [0, 0, 1],
  [1 / 90, 1 / 15, -1 / 3],
  [4 / 225, 0, -1 / 3],
  [11 / 900, -1 / 20, -1 / 6],
  [1 / 450, -1 / 30, 1 / 3],
  [0, 0, 0],
];

/**
 * A rising push cut short where one third remains falls as 1 - 2v/3
 * going back from release. The usual correction peaks at 6/5 of the
 * original push as the leg extends. Split that peak instead.
 *
 * Matching impulse and displacement gives sum(r[i]) = 19/6 and
 * sum(i*r[i]) = 37/6 for the four interior reactions. Thus
 * 2r[1] + r[2] = 10/3 + r[4]. The least possible maximum is 10/9,
 * reached by [10/9, 10/9, 17/18, 0]. Zero at the fourth knot would
 * unload the contact early. Keep the peak at the second knot, where
 * the leg is still bent. Return to the original reaction at one eighth
 * of the rise. Matching the same moments gives [479/576, 19/192] at
 * the other two knots. Integrate the difference twice.
 */
const LIMITED: typeof ADDED = [
  [0, 0, 1],
  [1 / 192, 1 / 16, 0],
  [91416 / 5184000, 1824 / 172800, -17 / 45],
  [68244 / 5184000, -8706 / 172800, -8004 / 34560],
  [12708 / 5184000, -6354 / 172800, 12708 / 34560],
  [0, 0, 0],
];

/** Pieces of an eased time. */
const PIECES: number = ADDED.length - 1;

function shareAt(profile: typeof ADDED, index: number): number {
  return profile === LIMITED && index === 1 ? 1 / 8 : index / PIECES;
}

/** Part of the speed of a landing below which the mass counts as at rest. */
const STILL: number = 1e-6;

/** Greatest displacement of the usual correction, where its rate is zero. */
const FARTHEST: number = 4 / 225;

// The limited correction still rises at the second knot. Its acceleration
// stays at least as negative as that of the third knot until it turns.
const LIMITED_REACH: number = LIMITED[2]![0] - LIMITED[2]![1] * LIMITED[2]![1] / (2 * LIMITED[3]![2]);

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
 * A lean already follows the changing lift. At a flight boundary a small error of its cubic
 * can exceed the remaining normal force. Take out only the sideways error against the
 * direction in which the neighbouring part of that same cubic presses.
 *
 * @param leads What contacts without a joint to the root settle, by stretch.
 * @param leans Whether the level way over a stretch follows its load, by stretch.
 * @param verticalSeconds Boundaries of the height cubics, including any rise carried by the joints.
 *
 * @reference A. W. Winkler, C. D. Bellicoso, M. Hutter, J. Buchli, "Gait and Trajectory Optimization for Legged Systems Through Phase-Based End-Effector Parameterization", IEEE Robotics and Automation Letters 3(3), 2018, https://doi.org/10.1109/LRA.2018.2798285: the force of a foot is a smooth curve over its stance and is zero at both ends of it. Departure: nothing is optimized, one force of straight pieces at each end corrects a way that is known.
 */
export function easeLoads(
  { stretches, wants, base, end: target }: Pick<IMassCourse, "stretches" | "wants" | "base" | "end">,
  { fall, near, tolerance }: Pick<IMassWorld, "fall" | "near" | "tolerance">,
  leads: readonly (readonly IMassLed[])[],
  { seconds, read }: Pick<IMassLaid, "seconds" | "read">,
  leans: readonly boolean[],
  verticalSeconds: readonly number[] = seconds,
): IMassTrack & {
  /** Fit the shear once the clock of the recorded mass is known. */
  readonly atCuts?: (cuts: readonly number[]) => IMassTrack["read"];
} {
  if (base || fall <= 0) return { seconds, read };
  const isBorne = (index: number): boolean => {
    const one: IMassStretch | undefined = stretches[index];
    return one !== undefined &&
      one.law === "borne" &&
      one.source.contacts.length > 0 &&
      one.holders.length === 0 &&
      leads[index]!.length === 0;
  };
  /** Whether the movement goes on from the stretch before without a jump of its rate. */
  const goesOn = (index: number): boolean => stretches[index]!.pushes.length === 0 &&
    stretches[index]!.joins.length === 0;

  let sortedStopKeys: readonly number[] | undefined;
  const eased: readonly IEased[] = stretches.flatMap((
    { law, begin, end },
    index,
  ): readonly IEased[] =>
    (law !== "free"
      ? []
      : [
          ...(isBorne(index - 1) && goesOn(index) ? ease(index - 1, begin, -1, end - begin) : []),
          ...(isBorne(index + 1) && goesOn(index + 1) ? ease(index + 1, end, 1, end - begin) : []),
        ]),
  );
  if (eased.length === 0) return { seconds, read };
  return {
    landings: new Set(eased.flatMap(({ edge, landing }) => landing ? [edge] : [])),
    releases: new Set(eased.flatMap(({ edge, sign }) => sign < 0 ? [edge] : [])),
    seconds: [
      ...seconds,
      ...eased.flatMap(({ edge, sign, length, profile }) => Array.from({ length: PIECES }, (
        _,
        index,
      ) => edge + sign * length * shareAt(profile, index + 1))),
    ],
    read: along(eased),
    ...(eased.some(({ fit }) => fit) && {
      atCuts: (cuts: readonly number[]) => along(eased.map((one) => {
        if (!one.fit) return one;
        const { edge, sign } = one;
        let low = 0;
        let high = cuts.length;
        while (low < high) {
          const mid = (low + high) >>> 1;
          if (cuts[mid]! < edge) low = mid + 1;
          else high = mid;
        }
        const next = cuts[low + sign];
        if (cuts[low] !== edge || next === undefined) return one;
        const lack = one.fit(sign * (next - edge));
        return lack === one.lack ? one : { ...one, lack };
      })),
    }),
  };

  function along(edges: readonly IEased[]): IMassTrack["read"] {
    if (edges.length <= 4) {
      return (second, side, bearer) => {
        let { place, rate }: IMassPoint = read(second, side, bearer);
        for (let i: number = 0; i < edges.length; ++i) {
          const { edge, sign, length, lack, profile } = edges[i]!;
          const v: number = (sign * (second - edge)) / length;
          if (v <= 0 || v >= 1) continue;
          const [way, pace]: readonly [number, number] = addedAt(v, profile);
          place = AutoMovieGeometryVector3.addScaled(place, lack, length * length * way);
          rate = AutoMovieGeometryVector3.addScaled(rate, lack, sign * length * pace);
        }
        return { place, rate };
      };
    }
    const ordered = edges
      .map((item, order) => ({
        item,
        order,
        start: item.sign > 0 ? item.edge : item.edge - item.length,
        end: item.sign > 0 ? item.edge + item.length : item.edge,
      }))
      .sort((a, b) => a.start - b.start || a.order - b.order);
    const maxEnd: Float64Array = new Float64Array(ordered.length);
    let furthest: number = -Infinity;
    for (let i: number = 0; i < ordered.length; ++i) {
      const end: number = ordered[i]!.end;
      if (end > furthest) furthest = end;
      maxEnd[i] = furthest;
    }
    return (second, side, bearer) => {
      let { place, rate }: IMassPoint = read(second, side, bearer);
      let lo: number = 0;
      let hi: number = ordered.length;
      while (lo < hi) {
        const mid: number = (lo + hi) >>> 1;
        if (ordered[mid]!.start < second) lo = mid + 1;
        else hi = mid;
      }
      if (lo === 0 || maxEnd[lo - 1]! <= second) return { place, rate };
      // Collect matching spans in original declaration order for bit-identical sums.
      const hits: typeof ordered = [];
      for (let i: number = lo - 1; i >= 0 && maxEnd[i]! > second; --i) {
        const entry = ordered[i]!;
        if (second < entry.end) hits.push(entry);
      }
      if (hits.length > 1) hits.sort((a, b) => a.order - b.order);
      for (let i: number = 0; i < hits.length; ++i) {
        const { edge, sign, length, lack, profile } = hits[i]!.item;
        const v: number = (sign * (second - edge)) / length;
        if (v <= 0 || v >= 1) continue;
        const [way, pace]: readonly [number, number] = addedAt(v, profile);
        place = AutoMovieGeometryVector3.addScaled(place, lack, length * length * way);
        rate = AutoMovieGeometryVector3.addScaled(rate, lack, sign * length * pace);
      }
      return { place, rate };
    };
  }

  /**
   * What is added on one side of an edge.
   *
   * @param index The stretch that bears the mass there.
   * @param sign Whether it lies behind the edge or before it.
   * @param flight Seconds of the flight on the other side.
   */
  function ease(
    index: number,
    edge: number,
    sign: 1 | -1,
    flight: number,
  ): readonly IEased[] {
    const [borne, free]: readonly AutoMovieCompilerSide[] = sign > 0
      ? ["right", "left"]
      : ["left", "right"];
    const start: IMassPoint = read(edge, borne!);
    const { rate } = start;
    const duration: number = Math.abs(rate.y) / fall;
    const room: number = roomFrom(index, edge, sign);
    const span: number = Math.min(
      duration,
      room,
      sign > 0 ? stopBehind(edge, Math.abs(rate.y)) / 2 : Infinity,
    );
    if (span <= near) return [];
    const changeOver = (dt: number, side: AutoMovieCompilerSide): IAutoMovieVector3 =>
      AutoMovieGeometryVector3.scale(
        AutoMovieGeometryVector3.subtract(read(edge + dt, side).rate, read(edge, side).rate),
        1 / dt,
      );
    const flying: IAutoMovieVector3 = changeOver(-sign * BESIDE * flight, free!);
    const change: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(
      flying,
      changeOver(sign * BESIDE * span, borne!),
    );
    // When even a free fall from rest would take longer to attain this
    // speed than remains to brake it, keep the load reserved by lower()
    // throughout the uncommanded stop, including its first instant.
    // Subtracting the edge from the final clock and dividing speed by
    // gravity may round equal durations in opposite directions.
    const finish = stretches[stretches.length - 1]!.end;
    const rounding = Number.EPSILON * (Math.abs(edge) + Math.abs(finish) + duration);
    const braking: boolean = sign > 0 && rate.y < 0 && target === null &&
      room + rounding < duration && room === finish - edge &&
      !wants.some(({ second }) => second - edge > near);
    const desired: number = braking ? change.y + fall * BORNE : change.y;
    if (desired >= 0) return [];
    const [length, y, closing, profile = ADDED] = braking
      ? [span, desired, undefined] as const
      // Another force on the borne mass holds a part of the weight, so a release then lacks no more than its flight tells.
      : roomForPush(edge, span, sign < 0 && stretches[index]!.source.applied.length ? -desired : Infinity, sign);
    // A load that is less than nothing at the edge is no push, and nobody sees what stays within the tolerance.
    if (y >= 0 || length <= near) return [];
    const adjusted = !braking && y !== change.y && !leans[index]
      ? AutoMovieGeometryVector3.scale(change, y / change.y)
      : change;
    if (
      (leans[index] ? -y : AutoMovieGeometryVector3.length(adjusted)) * length * length *
        (profile === LIMITED ? LIMITED_REACH : FARTHEST) <=
      tolerance
    )
      return [];
    let fit: IEased["fit"];
    const lack: IAutoMovieVector3 = leans[index]
      ? beside()
      : closing && !stretches[index]!.source.applied.length
        ? closing
        : braking
          ? AutoMovieGeometryVector3.scale(change, y / change.y)
          : adjusted;
    return [{ edge, sign, length, lack, profile, landing: sign > 0 && !braking, ...(fit && { fit }) }];

    /**
     * Keep the reaction parallel at both ends of the first cubic over a leaning support.
     *
     * A lean is no cubic, so `closing` misses its acceleration by the change of its jerk. With no
     * normal force left at the edge, even that small shear would lie outside every friction cone.
     */
    function beside(): IAutoMovieVector3 {
      const { inner, applied } = stretches[index]!.source;
      // A separate push can require a change of direction unrelated to lift.
      if (applied.length) return { x: 0, y, z: 0 };
      const plain: IAutoMovieVector3 = closing ?? { x: 0, y, z: 0 };
      // So can a turn, but not where the reaction is nothing at the edge.
      if (!closing && AutoMovieGeometryVector3.length(readInnerRate(inner, edge, borne!)) > 0)
        return plain;
      let step: number = length * shareAt(profile, 1);
      // The written Hermite piece ends at the first cut of either way.
      // A joint can divide it before the lean has another key.
      for (const knots of [seconds, verticalSeconds]) {
        for (const second of knots) {
          const distance: number = sign * (second - edge);
          if (distance > near && distance < step) step = distance;
        }
        if (seconds === verticalSeconds) break;
      }
      // A calculated knot can merge into the edge. Keep the original
      // height partition for the interior impulse and use only the
      // retained neighbour for the shear of the written Hermite cubic.
      const initial = shear(step, plain);
      fit = (span) => Math.abs(span - step) <= near ? initial : shear(span, plain);
      return initial;
    }

    function shear(step: number, plain: IAutoMovieVector3): IAutoMovieVector3 {
      const dt: number = sign * step;
      if (edge + dt === edge) return plain;
      const next: IMassPoint = read(edge + dt, free!);
      // The two accelerations of the Hermite piece, relative to free flight. The
      // change in velocity gives their mean, the displacement gives their difference.
      const mean: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(
        AutoMovieGeometryVector3.scale(AutoMovieGeometryVector3.subtract(next.rate, rate), 1 / dt),
        flying,
      );
      const bend: IAutoMovieVector3 = AutoMovieGeometryVector3.scale(
        AutoMovieGeometryVector3.subtract(
          AutoMovieGeometryVector3.scale(AutoMovieGeometryVector3.subtract(next.place, start.place), 1 / dt),
          AutoMovieGeometryVector3.scale(AutoMovieGeometryVector3.add(rate, next.rate), 0.5),
        ),
        6 / dt,
      );
      const a: IAutoMovieVector3 = AutoMovieGeometryVector3.add(mean, bend);
      const b: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(mean, bend);
      // The correction D acts in full at the edge and by a fraction f at the next
      // knot. Solve (a + D) × (b + f D) = 0 with its vertical component already set.
      const fraction: number = 1 + (profile[1]![2] - 1) * step / (shareAt(profile, 1) * length);
      const over: number = b.y - fraction * a.y;
      if (over <= 0 || b.y + fraction * y <= 0)
        return closing ? { x: -a.x, y, z: -a.z } : plain;
      const along = (axis: "x" | "z"): number =>
        ((a.y + y) * b[axis] - (b.y + fraction * y) * a[axis]) / over;
      return { x: along("x"), y, z: along("z") };
    }
  }

  /**
   * Read from the free edge into the support, backwards at release and
   * forwards at landing. The mean over a short interval misses the
   * one-sided push by half of its change there, and a reaction that is not
   * quite nothing at the edge still needs friction. So take the push at the
   * edge itself on both kinds of edges. Farther from the edge the last
   * positive lobe of ADDED takes up to a third of the outgoing push from an
   * earlier, often lighter load. Give it only the time over which that much
   * push is available. Shortening the whole curve keeps both its displacement
   * and its impulse zero.
   *
   * On a cubic the load per kilogram is linear. The mean on each half
   * gives its value at that quarter, so two differences of rates locate the
   * first crossing exactly, even when the acceleration jumps at a key.
   *
   * @param most Greatest correction at the edge.
   * @returns Its length, the upright acceleration that is lacking at the edge, and all three axes of that one.
   */
  function roomForPush(
    edge: number,
    span: number,
    most: number,
    sign: 1 | -1,
  ): readonly [length: number, change: number, closing?: IAutoMovieVector3, profile?: typeof ADDED] {
    let push: number = most;
    let closing: IAutoMovieVector3 | undefined;
    let length: number = span;
    let steepest: number = 0;
    const start: number = edge + sign * span;
    const cuts = sortSeconds([start, ...verticalSeconds.filter((second) =>
      sign * (second - edge) > near && sign * (start - second) > 0)], near);
    // Work towards the edge in each local cubic. A negative half
    // reverses both the rate difference and the time at a landing.
    const inward = sign > 0 ? "right" : "left";
    const outward = sign > 0 ? "left" : "right";
    let end: number = edge;
    for (let i = cuts.length - 1; i >= 0; --i) {
      const begin: number = cuts[sign > 0 ? cuts.length - 1 - i : i]!;
      const mid = begin + (end - begin) / 2;
      if (mid === begin || mid === end) return [0, 0];
      const middle = read(mid, "right").rate;
      const atEnd = read(end, inward).rate;
      const atBegin = read(begin, outward).rate;
      const share = (end - mid) / (end - begin);
      const late = fall + (atEnd.y - middle.y) / (end - mid);
      const early = fall + (middle.y - atBegin.y) / (mid - begin);
      const last = late + (late - early) * share;
      const first = early + (early - late) * (1 - share);
      if (end === edge) {
        push = Math.min(most, last);
        // A zero normal reaction admits no shear. Recover the acceleration
        // at the edge from the same two velocity means in all three axes.
        // A short secant alone still includes half a step of jerk.
        const cancel = (axis: "x" | "z"): number => {
          const after = (atEnd[axis] - middle[axis]) / (end - mid);
          const before = (middle[axis] - atBegin[axis]) / (mid - begin);
          return -after - (after - before) * share;
        };
        closing = { x: cancel("x"), y: -last, z: cancel("z") };
      }
      if (push <= 0) return [0, 0];
      const needed: number = push * ADDED[PIECES - 1]![2];
      // On one cubic the only interior minimum that can go below zero
      // lies one fifth from the start. Keep an already sound push intact.
      if (
        cuts.length === 1 &&
        first >= 0 &&
        first + (last -
        first) / PIECES >= needed
      )
        break;
      if (last < needed) {
        length = Math.min(length, sign * (end - edge));
        break;
      }
      limitAt(end, last);
      if (first < needed) {
        const crossing = sign * (end - edge + (begin - end) * (last - needed) / (last - first));
        // The straight lower bound must hold on both sides of every
        // intervening knot. Two endpoint checks suffice on each cubic.
        if (sign < 0 && most === Infinity && crossing <= length)
          return [Math.min(crossing, (push - needed) / steepest), -push, closing, LIMITED];
        length = Math.min(length, crossing);
        break;
      }
      limitAt(begin, first);
      end = begin;
    }
    return closing ? [length, -push, closing] : [length, -push];

    // Up to the first fifth, the correction takes push * (1 - slope * distance / length).
    // Both it and the original load are linear between keys. Check each side
    // of a key separately because only the rate has to be continuous there.
    function limitAt(second: number, available: number): void {
      if (available >= push) return;
      steepest = Math.max(steepest, (push - available) / (sign * (second - edge)));
      const slope: number = (1 - ADDED[1]![2]) * PIECES;
      length =
        Math.min(length, sign * (second - edge) * slope * push / (push - available));
    }
  }

  /**
   * Seconds from a landing until the mass sinks no farther, wherever the keys lie. Its legs may be folded
   * all the way there, and in the first half of that time it still has the room to sink a little more.
   */
  function stopBehind(edge: number, speed: number): number {
    const threshold: number = -STILL * speed;
    const sinks = (second: number): boolean => read(second, "left").rate.y < threshold;
    if (sortedStopKeys === undefined) {
      const combined: number[] = [...verticalSeconds];
      for (let i: number = 0; i < stretches.length; ++i)
        combined.push(stretches[i]!.end);
      combined.sort((a, b) => a - b);
      sortedStopKeys = combined;
    }
    const cutoff: number = edge + near;
    let lo: number = 0;
    let hi: number = sortedStopKeys.length;
    while (lo < hi) {
      const mid: number = (lo + hi) >>> 1;
      if (sortedStopKeys[mid]! <= cutoff) lo = mid + 1;
      else hi = mid;
    }
    let found: number = -1;
    for (let i: number = lo; i < sortedStopKeys.length; ++i) {
      if (!sinks(sortedStopKeys[i]!)) {
        found = i;
        break;
      }
    }
    if (found < 0) return Infinity;
    let [from, to]: [number, number] = [found === lo ? edge : sortedStopKeys[found - 1]!, sortedStopKeys[found]!];
    const span: number = to - from;
    if (span <= near) return to - edge;
    const r0: number = read(from, "right").rate.y - threshold;
    if (r0 >= 0) return from - edge;
    const r1: number = read(to, "left").rate.y - threshold;
    const rm: number = read(from + span / 2, "right").rate.y - threshold;
    // Between consecutive knots the vertical velocity of a cubic track is quadratic:
    // q(s) = r0 + b s + c s² on s ∈ [0, 1] with q(0) = r0 < 0 and q(1) = r1 >= 0.
    const b: number = 4 * rm - 3 * r0 - r1;
    const c: number = 2 * (r0 - 2 * rm + r1);
    const scale: number = Math.max(Math.abs(b), Math.abs(r0), Math.abs(r1));
    let share: number = -1;
    if (Math.abs(c) <= 1e-12 * scale) {
      if (b > 0) share = -r0 / b;
    } else {
      const disc: number = b * b - 4 * c * r0;
      if (disc >= 0) {
        const root: number = Math.sqrt(disc);
        share = b >= 0 ? (-2 * r0) / (b + root) : (-b + root) / (2 * c);
      }
    }
    if (share > 0 && share <= 1) {
      const at: number = from + share * span;
      if (Math.abs(read(at, "left").rate.y - threshold) <= STILL * speed)
        return at - edge;
    }
    while (to - from > near) {
      const middle: number = (from + to) / 2;
      if (sinks(middle)) from = middle;
      else to = middle;
    }
    return to - edge;
  }

  /** Seconds from an edge to the next place that is wanted, or to where something else decides the movement. */
  function roomFrom(index: number, edge: number, sign: 1 | -1): number {
    let last: number = index;
    while (isBorne(last + sign) && goesOn(Math.max(last, last + sign)))
      last += sign;
    const until: number = sign > 0
      ? stretches[last]!.end
      : stretches[last]!.begin;
    let room: number = sign * (until - edge);
    for (const { second } of wants) {
      const distance: number = sign * (second - edge);
      if (distance > near && distance < room) room = distance;
    }
    return room;
  }
}

/**
 * Way and rate that a unit of acceleration at the edge adds at a part of a unit of time behind it, below 1.
 *
 * They lie on the cubics that are written, so whoever reads the force that lifts the mass reads the one that is played.
 */
function addedAt(v: number, profile: typeof ADDED): readonly [way: number, rate: number] {
  const piece: number = v < shareAt(profile, 1) ? 0 : Math.max(1, Math.min(PIECES - 1, Math.floor(v * PIECES)));
  const [[way, rate, change], [, , next]] = [profile[piece]!, profile[piece + 1]!];
  const [t, bend]: readonly [number, number] = [
    v - shareAt(profile, piece),
    (next - change) / (shareAt(profile, piece + 1) - shareAt(profile, piece)),
  ];
  return [
    way + t * (rate + t * (change / 2 + (t * bend) / 6)),
    rate + t * (change + (t * bend) / 2),
  ];
}

/** What is added beside one edge of a flight. */
interface IEased {
  /** Refit the edge acceleration to the duration of its recorded cubic. */
  readonly fit?: (step: number) => IAutoMovieVector3;

  readonly profile: typeof ADDED;
  /** The edge has zero initial reaction, with no reserved braking load. */
  readonly landing: boolean;

  /** The second at which the contacts begin or end to bear. */
  readonly edge: number;

  /** Whether the eased time lies behind the edge or before it. */
  readonly sign: 1 | -1;

  /** Its seconds. */
  readonly length: number;

  /** The acceleration of the flight less the one that the way has at the edge, metres per second squared. */
  readonly lack: IAutoMovieVector3;
}
