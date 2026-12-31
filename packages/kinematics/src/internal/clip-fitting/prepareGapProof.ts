import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type { IAutoMovieQuaternion, IAutoMovieRigFreedom, IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieKinematicsClipFitting } from "../../services/AutoMovieKinematicsClipFitting";
import { chordRest } from "../curve-writing/chordRest";
import { speedRest } from "../curve-writing/speedRest";
import { quaternionAt } from "../frame-reading/quaternionAt";
import { vectorAt } from "../frame-reading/vectorAt";
import type { IFrameRates } from "../least-work/IFrameRates";
import { curveVariation } from "../least-work/curveVariation";
import type { ILedCoordinate } from "../rig-asking/ILedCoordinate";
import { BOUND_ROUNDING } from "../staged-motion/BOUND_ROUNDING";
import type { ClipFrameReader } from "./ClipFrameReader";
import type { IClipFrame } from "./IClipFrame";
import type { IClipJoint } from "./IClipJoint";
import type { IClipLink } from "./IClipLink";
import type { IClipNumber } from "./IClipNumber";
import type { IClipPose } from "./IClipPose";
import type { IClipRow } from "./IClipRow";
import type { IClipSpent } from "./IClipSpent";
import type { IGapProof } from "./IGapProof";
import type { ILaidClip } from "./ILaidClip";
import type { ILaidEnd } from "./ILaidEnd";
import type { IPlayedRates } from "./IPlayedRates";
import type { ISourceRates } from "./ISourceRates";
import { cutClipTrack } from "./cutClipTrack";
import { fixRigSite } from "./fixRigSite";
import { joinClipRows } from "./joinClipRows";
import { joinRates } from "./joinRates";
import { listNativeChannels } from "./listNativeChannels";
import { poseClipRow } from "./poseClipRow";
import { prepareClipInterpolation } from "./prepareClipInterpolation";
import { prepareClipRows } from "./prepareClipRows";
import { preparePlayedRates } from "./preparePlayedRates";
import { prepareSourceRates } from "./prepareSourceRates";
import { prepareWantedBody } from "./prepareWantedBody";
import { turnAbout } from "./turnAbout";

/** Where the coordinates begin in an `IClipRow`. */
const VALUES: number = 7;

/** Most parts for the ordinary comparison, which can also use acceleration. */
const MOST_PARTS: number = 32;

/** A first rate bounds the change of an active range limit. No poses are solved on the finer grid. */
const MOST_RANGE_PARTS: number = MOST_PARTS * MOST_PARTS;

/** How fast one difference between the played and the wanted rig changes over a whole gap, and how much of it this may add. */
interface ICheck {
  readonly first: number;
  readonly second: number;
  readonly limit: number;
  /** Speed of the lower bound on the unavoidable miss, where the range supplies one. */
  readonly lowerSpeed?: number;
}

/**
 * Prepare to prove that the cubics through all samples follow the recording between these.
 *
 * What a gap may miss is compared with `prepareWantedBody`, which needs no solve. The difference between the played and
 * the wanted link is a vector and a matrix whose second rates are bounded by those of both. Between two places that are
 * `d` apart it exceeds the greater one of its lengths there by at most `d^2 / 8` times the second rate, and by at most
 * `d / 2` times the first one. A few readings between the samples are therefore enough, and a slow gap needs none.
 *
 * A joint that its range cuts, or that lacks an axis, misses its attitude however it is played, and that is told as such.
 * A solve at a reading can expose an avoidable miss. To certify a constrained gap we also need a lower
 * bound on the unavoidable miss throughout the gap. A gap may take half of the tolerance. The rest is that of the keys.
 *
 * @param channels The coordinate of each mapped number.
 * @param values The compared pose of the rig.
 * @param scale Factor on lengths.
 * @param read Reads the recording at a second.
 */
export function prepareGapProof({ props, links, joints, compared, numbers, channels, led, values, scale, read, solve, sweep }: {
  readonly props: AutoMovieKinematicsClipFitting.IProps;
  readonly links: readonly IClipLink[];
  readonly joints: readonly IClipJoint[];
  readonly compared: IClipFrame;
  readonly numbers: readonly IClipNumber[];
  readonly channels: readonly number[];
  readonly led: readonly ILedCoordinate[];
  readonly values: Float64Array;
  readonly scale: number;
  readonly read: ClipFrameReader;

  /** The nearest pose that the rig can take at one reading. */
  readonly solve: (frame: IClipFrame) => IClipPose;

  /** Place the links for a pose. */
  readonly sweep: (pose: IClipPose) => Float64Array;
}): (laid: ILaidClip, budget: number) => IGapProof {
  const { rig, map, tolerance } = props;
  const count: number = rig.links.length;
  const [farthest, widest]: readonly [number, number] = [tolerance.distance / 2, chordOf(AutoMovieGeometryMath.radians(tolerance.angle / 2))];
  const wanted = prepareWantedBody({ props, links, joints, compared, values, scale });
  const rateSource = prepareSourceRates(links);
  const ratePlayed = preparePlayedRates(rig, led);
  const native: ReadonlySet<number> = listNativeChannels(numbers);
  const carrier: number = map.carrier === undefined ? 0 : links.findIndex(({ id }) => id === map.carrier);
  const outs: Float64Array = new Float64Array(count);
  const reach = angularReach(rig);
  // The first joint origin is fixed in root space. Every later rigid
  // offset can move at most its length from the preceding origin.
  const origins: ({ centre: IAutoMovieVector3; radius: number } | null)[] = [null];
  for (let link = 1; link < count; ++link) {
    const { parent, joint } = rig.links[link]!;
    const { motion, frame } = rig.rig.joints![joint]!;
    const prior = origins[parent];
    if (motion.type === "axes" && motion.axes.some((axis) => axis.motion !== "turn"))
      origins.push(null);
    else if (parent === 0) origins.push({ centre: frame.position, radius: 0 });
    else if (prior) {
      const cap = reach[parent];
      const arm = AutoMovieGeometryVector3.length(frame.position);
      // For an angular cap smaller than sixty degrees the chord about
      // the centred offset gives a tighter ball than the whole arm.
      const narrow = cap && cap.angle < Math.PI / 3;
      const centre = narrow ? AutoMovieGeometryVector3.add(prior.centre,
        AutoMovieGeometryQuaternion.rotateVector(cap.rotation, frame.position)) : prior.centre;
      const radius = prior.radius + (narrow ? arm * chordOf(cap.angle) : arm);
      const rounding = BOUND_ROUNDING * (1 + radius + arm + AutoMovieGeometryVector3.length(prior.centre));
      origins.push({ centre, radius: radius + rounding });
    } else origins.push(null);
  }
  for (const [site, { link }] of rig.sites.entries())
    if (link >= 0) outs[link] = Math.max(outs[link]!, AutoMovieGeometryVector3.length(fixRigSite(rig, site).transform.position));

  /** The difference of the way of the root, whose rates vanish where both are the same cubic. */
  const rateRoot = (start: number, end: number, source: ISourceRates, { coefficients }: IPlayedRates): Float64Array => {
    const { parent, translation }: IClipLink = links[carrier]!;
    const own: Float64Array = coefficients.slice(0, 12);
    if (parent >= 0) {
      const way: Float64Array = source.link(carrier, -1).place;
      return curveVariation({ coefficients: own, seconds: 1 }, false).map((rate, order) => rate + scale * way[order]!);
    }
    if (translation !== null) {
      const track: Float64Array = cutClipTrack(translation, start, end).coefficients;
      for (let order: number = 1; order < 4; ++order) {
        const { x, y, z } = AutoMovieGeometryQuaternion.rotateVector(map.place.turn, { x: track[order]!, y: track[4 + order]!, z: track[8 + order]! });
        [x, y, z].forEach((part, axis) => { own[4 * axis + order]! -= scale * part; });
      }
    }
    return curveVariation({ coefficients: own, seconds: 1 }, false);
  };

  /** The difference of a mapped number. One of a rotation changes with half the turn. */
  const checkNumber = (channel: number, start: number, end: number, source: ISourceRates, played: IPlayedRates): ICheck => {
    const { track, component } = numbers[channel]!;
    const { factor, offset, error } = map.channels[channel]!;
    const coordinate: number = channels[channel]!;
    const own: Float64Array = played.coordinate(coordinate);
    const alone: ICheck = { first: own[1]!, second: own[2]!, limit: error / 2 };
    const { least, most } = rig.coordinates[coordinate]!;
    if (track.interpolation === "step" || track.times.length === 1 || least === most) return alone;
    const line: Float64Array | undefined = native.has(channel)
      ? cutClipTrack(track, start, end).coefficients.subarray(4 * component, 4 * component + 4)
      : undefined;
    // A normalized quaternion component lies in [-1, 1].
    const range: { readonly least: number; readonly greatest: number } = line
      ? AutoMovieGeometryCubicPieceOperations.cubicRange(line, 0, 0, 1)
      : { least: -1, greatest: 1 };
    const size: number = line
      ? Math.abs(line[0]!) + Math.abs(line[1]!) + Math.abs(line[2]!) + Math.abs(line[3]!)
      : 1;
    const rounding: number = BOUND_ROUNDING * (1 + Math.abs(offset) + Math.abs(factor) * size);
    const [one, other]: readonly [number, number] = [factor * range.least + offset, factor * range.greatest + offset];
    const low: number = Math.min(one, other) - rounding;
    const high: number = Math.max(one, other) + rounding;
    if (high <= least || low >= most) return alone;
    // Where the number passes the limit by e, the nearest legal one is at
    // most e away. That moves the difference by e at each end and by e
    // between them, so the smooth law still holds within a limit less 2 e.
    const passed: number = Math.max(0, least - low, high - most);
    const corner: boolean = 4 * passed > alone.limit;
    const limit: number = corner ? alone.limit : alone.limit - 2 * passed;
    if (!line) {
      const turn: Float64Array = source.turn(track);
      return {
        first: own[1]! + Math.abs(factor) * turn[1]! / 2,
        second: corner ? Infinity : own[2]! + Math.abs(factor) * (turn[2]! / 2 + turn[1]! * turn[1]! / 4),
        limit,
      };
    }
    const begin: number = 4 * (VALUES + coordinate);
    const delta: Float64Array = curveVariation({
      coefficients: line.map((part, order) => played.coefficients[begin + order]! - factor * part),
      seconds: 1,
    }, false);
    // At a stop the difference is continuous and follows one of these
    // two laws on either side. Its second derivative need not exist.
    return corner
      ? { first: Math.max(own[1]!, delta[1]!), second: Infinity, limit }
      : { first: delta[1]!, second: delta[2]!, limit };
  };

  /** List what is compared: the place and the attitude of each link, the mapped numbers and the ends. */
  const listChecks = (from: IClipFrame, to: IClipFrame, a: IClipRow, b: IClipRow, laid: ILaidClip, index: number): readonly ICheck[] => {
    const seconds: number = to.time - from.time;
    const source: ISourceRates = rateSource(from.time, to.time);
    const played: IPlayedRates = ratePlayed(a, b, seconds);
    const way: Float64Array = rateRoot(from.time, to.time, source, played);
    const asked: readonly IFrameRates[] = wanted.rate(from, source, played);
    const shown: IFrameRates[] = [];
    const checks: ICheck[] = [];
    for (let link: number = 0; link < count; ++link) {
      shown.push(link === 0
        ? { place: new Float64Array(5), turn: played.rootTurn }
        : joinRates(shown[rig.links[link]!.parent]!, played.joint(link)));
      const [own, other]: readonly [IFrameRates, IFrameRates] = [shown[link]!, asked[link]!];
      const turned = (order: 1 | 2): number => own.turn[order]! + other.turn[order]!;
      const moved = (order: 1 | 2): number =>
        way[order]! + own.place[order]! + other.place[order]! + (outs[link] === 0 ? 0 : outs[link]! * turned(order));
      const speed = other.turn[1]! + asked[0]!.turn[1]!;
      const origin = origins[link];
      const lever = origin ? AutoMovieGeometryVector3.length(origin.centre) : 0;
      const drift = origin ? other.place[1]! + (lever === 0 ? 0 : lever * asked[0]!.turn[1]!) : 0;
      checks.push(
        { first: moved(1), second: moved(2), limit: farthest,
          ...((origin || (reach[link] && outs[link] !== 0)) &&
            { lowerSpeed: drift + (reach[link] && outs[link] !== 0 ? speed * outs[link]! : 0) }) },
        { first: turned(1), second: turned(2), limit: widest, ...(reach[link] && { lowerSpeed: speed }) },
      );
    }
    for (const channel of map.channels.keys())
      checks.push(checkNumber(channel, from.time, to.time, source, played));
    for (const { end, rows, rates } of laid.ends) {
      const coefficients: Float64Array = new Float64Array(12);
      for (let axis: number = 0; axis < 3; ++axis)
        AutoMovieGeometryCubicPieceOperations.writeCubicPiece(
          coefficients, 4 * axis, 1,
          rows[index]![axis]!, rates[index]![axis]! * seconds, rows[index + 1]![axis]!, rates[index + 1]![axis]! * seconds,
        );
      const own: Float64Array = curveVariation({ coefficients, seconds: 1 }, false);
      const other: Float64Array = end.rate(source);
      checks.push({ first: own[1]! + other[1]!, second: own[2]! + other[2]!, limit: farthest });
    }
    return checks;
  };

  /** The lengths of the same differences at one second. */
  const measure = (frame: IClipFrame, pose: IClipPose, ends: readonly Float64Array[], laid: readonly ILaidEnd[]): IComparison => {
    const own: Float64Array = sweep(pose);
    const other: Float64Array = wanted.place(frame, pose);
    const misses: Float64Array = new Float64Array(2 * count + map.channels.length + ends.length);
    for (let link: number = 0; link < count; ++link) {
      const turned: number = chordOf(AutoMovieGeometryQuaternion.angle(quaternionAt(own, 7 * link + 3), quaternionAt(other, 7 * link + 3)));
      misses[2 * link] = AutoMovieGeometryVector3.distance(vectorAt(own, 7 * link), vectorAt(other, 7 * link)) + outs[link]! * turned;
      misses[2 * link + 1] = turned;
    }
    for (const [channel, { factor, offset }] of map.channels.entries()) {
      const coordinate = channels[channel]!;
      const { least, most } = rig.coordinates[coordinate]!;
      const raw = frame.numbers[channel]! * factor + offset;
      // The nearest legal scalar is the original transfer law. The
      // separate clipping report still measures its departure from raw.
      const target = Math.max(least, Math.min(most, raw));
      misses[2 * count + channel] = Math.abs(pose.values[coordinate]! - target);
    }
    for (const [index, place] of ends.entries())
      misses[2 * count + map.channels.length + index] = AutoMovieGeometryVector3.distance(vectorAt(place, 0), vectorAt(laid[index]!.end.place(frame), 0));
    return { misses, other };
  };

  /** The gaps of earlier rounds. One whose ends have not changed keeps its verdict. */
  const known: Map<IClipFrame, IKnownGap> = new Map();

  return (laid, budget) => {
    const { frames, poses, rates, ends } = laid;
    const rows: ReturnType<typeof prepareClipRows> = prepareClipRows(frames, poses, rates);
    const sampled: Map<number, IComparison> = new Map();
    const missAt = (index: number): IComparison => {
      const miss = sampled.get(index) ??
        measure(frames[index]!, poses[index]!, ends.map((one) => one.rows[index]!), ends);
      sampled.set(index, miss);
      return miss;
    };

    const prove = (index: number, a: IClipRow, b: IClipRow): IGapSpend | null => {
      const [from, to]: readonly [IClipFrame, IClipFrame] = [frames[index]!, frames[index + 1]!];
      const seconds: number = to.time - from.time;
      const checks: readonly ICheck[] = listChecks(from, to, a, b, laid, index);
      const restOf = ({ first, second }: ICheck, width: number): number =>
        Math.min(speedRest(first, width), chordRest(second, width));
      const spend = (added: (check: ICheck, index: number) => number): IClipSpent => {
        let [distance, turned]: [number, number] = [0, 0];
        for (let link: number = 0; link < count; ++link) {
          distance = Math.max(distance, added(checks[2 * link]!, 2 * link));
          turned = Math.max(turned, added(checks[2 * link + 1]!, 2 * link + 1));
        }
        return { distance: Math.min(distance, farthest), angle: Math.min(AutoMovieGeometryMath.degrees(turnOf(turned)), tolerance.angle / 2) };
      };
      const left = missAt(index);
      const right = missAt(index + 1);
      const endpoint = (i: number): number => Math.max(left.misses[i]!, right.misses[i]!);
      const whole = (check: ICheck, i: number): number => endpoint(i) + restOf(check, 1);
      if (checks.every((check, i) => whole(check, i) <= check.limit)) return spend(whole);

      // Half of the part is left for what the readings between the samples show.
      let parts: number = 2;
      const at = (part: number): number => from.time + seconds * (part / parts);
      // A rounded sample at a distant time can move by a significant
      // fraction of a gap. Bound the widest actual gap, including the last.
      const widest = (): number => {
        let previous = from.time;
        let span = 0;
        for (let part = 1; part <= parts; ++part) {
          const second = part === parts ? to.time : at(part);
          if (previous >= second || second > to.time) return Infinity;
          span = Math.max(span, second - previous);
          previous = second;
        }
        return span / seconds;
      };
      let width = widest();
      while (width < Infinity && !checks.every((check) => restOf(check, width) <= check.limit / 2)) {
        if (parts >= MOST_PARTS) return null;
        parts *= 2;
        width = widest();
      }
      if (width === Infinity) return null;
      // Both endpoints are already solves. Account for the full miss when
      // it fits, just as for a reading solved inside this gap.
      const constrained = new Set<number>();
      const rests = Float64Array.from(checks, (check) => restOf(check, width));
      const added: Float64Array = Float64Array.from(checks, (check, i) => {
        const rest = rests[i]!;
        const miss = endpoint(i) + rest;
        if (miss <= check.limit) return miss;
        constrained.add(i);
        return rest;
      });
      const coarse: IComparison[] = [left];
      for (let part: number = 1; part < parts; ++part) {
        const second = at(part);
        const elapsed = second - from.time;
        const weigh = prepareClipInterpolation(seconds, elapsed);
        const frame: IClipFrame = read(second, false);
        const comparison = measure(
          frame,
          poseClipRow(rig, led, joinClipRows(a, b, seconds, elapsed)),
          ends.map((one) => one.rows[index]!.map((value, axis) =>
            weigh(value, one.rates[index]![axis]!, one.rows[index + 1]![axis]!, one.rates[index + 1]![axis]!))),
          ends,
        );
        coarse.push(comparison);
        const miss = comparison.misses;
        // Only where the rig does not come near enough is it asked how near it can come.
        const isNear: boolean = checks.every((check, i) => miss[i]! + rests[i]! <= check.limit);
        const least: Float64Array | null = isNear ? null : measure(frame, solve(frame), ends.map(({ end }) => end.place(frame)), ends).misses;
        for (const [i, check] of checks.entries()) {
          const rest: number = rests[i]!;
          // A feasible pose gives an upper bound on the minimum miss. It
          // can disprove the fit here, but cannot certify it between readings.
          if (miss[i]! + rest > check.limit) constrained.add(i);
          const over: number = miss[i]! + rest <= check.limit
            ? miss[i]! + rest : Math.max(0, miss[i]! - least![i]!) + rest;
          if (!(over <= check.limit)) return null;
          added[i] = Math.max(added[i]!, over);
        }
      }
      if (constrained.size === 0) return spend((_, i) => added[i]!);

      // The excess above the angular cap changes at most as fast as the
      // observed error plus the cap distance. The latter is Lipschitz even
      // as the target enters or leaves the attainable range.
      const limited = [...constrained];
      if (limited.some((i) => checks[i]!.lowerSpeed === undefined))
        return { distance: farthest, angle: tolerance.angle / 2, uncertain: true };
      const travel = (i: number): number =>
        speedRest(checks[i]!.first + checks[i]!.lowerSpeed!, width);
      while (limited.some((i) => travel(i) > checks[i]!.limit / 2)) {
        if (parts >= MOST_RANGE_PARTS) return null;
        parts *= 2;
        width = widest();
        if (width === Infinity) return null;
      }
      const stride = parts / coarse.length;
      coarse.push(right);
      const margins = limited.map((i) => ({ i, rest: travel(i) }));
      for (let part = 0; part <= parts; ++part) {
        const second = at(part);
        const { misses, other } = part % stride === 0 ? coarse[part / stride]! : measure(
          read(second, false), poseClipRow(rig, led, joinClipRows(a, b, seconds, second - from.time)), [], [],
        );
        const root = quaternionAt(other, 3);
        let previous = -1;
        let lower = 0;
        for (const { i, rest } of margins) {
          const link = Math.floor(i / 2);
          if (link !== previous && reach[link]) {
            const cap = reach[link]!;
            const base = AutoMovieGeometryQuaternion.multiply(root, cap.rotation);
            const target = quaternionAt(other, 7 * link + 3);
            const apart = AutoMovieGeometryQuaternion.angle(base, target);
            lower = chordOf(Math.max(0, apart - cap.angle - BOUND_ROUNDING));
            // A turn leaves its axis unchanged. All other turns together
            // can carry that axis only through the remaining angle.
            if (cap.axis !== null) {
              const from = AutoMovieGeometryQuaternion.rotateVector(base, cap.axis);
              const to = AutoMovieGeometryQuaternion.rotateVector(target, cap.axis);
              const tilt = directionAngle(from, to);
              lower = Math.max(lower, chordOf(Math.max(0, tilt - cap.spread - BOUND_ROUNDING)));
            }
            // If P and Q turn about u and v, the angle from u to PQv
            // equals the angle from u to v. Other turns widen this interval.
            if (cap.crossing) {
              const { before, after, angle, spread } = cap.crossing;
              const from = AutoMovieGeometryQuaternion.rotateVector(base, before);
              const to = AutoMovieGeometryQuaternion.rotateVector(target, after);
              const error = Math.abs(directionAngle(from, to) - angle);
              lower = Math.max(lower, chordOf(Math.max(0, error - spread - BOUND_ROUNDING)));
            }
            previous = link;
          }
          const scale = i % 2 === 0 ? outs[link]! : 1;
          const origin = i % 2 === 0 ? origins[link] : null;
          let radial = 0;
          if (origin) {
            const { add, distance, length } = AutoMovieGeometryVector3;
            const anchor = add(vectorAt(other, 0), AutoMovieGeometryQuaternion.rotateVector(root, origin.centre));
            const point = vectorAt(other, 7 * link);
            const rounding = BOUND_ROUNDING * (1 + length(anchor) + length(point) + length(origin.centre));
            radial = Math.max(0, distance(anchor, point) - origin.radius - rounding);
          }
          const angular = previous === link ? scale * lower : 0;
          const over = Math.max(0, misses[i]! - radial - angular) +
            BOUND_ROUNDING * (misses[i]! + scale + radial) + rest;
          if (!(over <= checks[i]!.limit)) return null;
          added[i] = Math.max(added[i]!, over);
        }
      }
      return spend((_, i) => added[i]!);
    };

    const open: number[] = [];
    const spent: IClipSpent[] = [];
    const retained: Set<number> = new Set();
    for (let index: number = 0; index + 1 < frames.length; ++index) {
      const [from, to]: readonly [IClipFrame, IClipFrame] = [frames[index]!, frames[index + 1]!];
      if (from.jumps || to.time <= from.time) {
        spent.push(NOTHING);
        continue;
      }
      const ways: readonly Float64Array[] = ends.flatMap((one) =>
        [one.rows[index]!, one.rates[index]!, one.rows[index + 1]!, one.rates[index + 1]!]);
      const gap: IKnownGap = { to, a: rows.sample(index), b: rows.sample(index + 1), ways, spent: null };
      const before: IKnownGap | undefined = known.get(from);
      const answer: IGapSpend | null = before !== undefined && isSameGap(before, gap)
        ? before.spent
        : prove(index, gap.a, gap.b);
      known.set(from, { ...gap, spent: answer });
      if (answer !== null) {
        if (answer.uncertain) {
          retained.add(index);
          retained.add(index + 1);
        }
        spent.push({ distance: answer.distance, angle: answer.angle });
        continue;
      }
      spent.push({ distance: farthest, angle: tolerance.angle / 2 });
      const middle: number = from.time + (to.time - from.time) / 2;
      if (to.time - from.time < tolerance.time || middle <= from.time || middle >= to.time || open.length >= budget) {
        retained.add(index);
        retained.add(index + 1);
      } else open.push(middle);
    }
    return { open, spent, retained, isUndecided: retained.size !== 0 };
  };
}

const NOTHING: IClipSpent = { distance: 0, angle: 0 };

/** Centre of the allowed turns, maximum departure and the smaller departure of one unit axis. */
interface IReach {
  readonly rotation: IAutoMovieQuaternion;
  readonly angle: number;
  readonly axis: IAutoMovieVector3 | null;
  readonly spread: number;
  readonly crossing: ICrossing | null;
}

/** Two directions in the final joint frame and the allowed change in their angle. */
interface ICrossing {
  readonly before: IAutoMovieVector3;
  readonly after: IAutoMovieVector3;
  readonly angle: number;
  readonly spread: number;
}

function directionAngle(a: IAutoMovieVector3, b: IAutoMovieVector3): number {
  const { length, cross, dot } = AutoMovieGeometryVector3;
  return AutoMovieGeometryMath.atan2(length(cross(a, b)), dot(a, b));
}

function carryCrossing(pair: ICrossing | null, rotation: IAutoMovieQuaternion): ICrossing | null {
  if (!pair) return null;
  const inverse = AutoMovieGeometryQuaternion.inverse(rotation);
  return {
    ...pair,
    before: AutoMovieGeometryQuaternion.rotateVector(inverse, pair.before),
    after: AutoMovieGeometryQuaternion.rotateVector(inverse, pair.after),
    spread: pair.spread + BOUND_ROUNDING,
  };
}

/**
 * Rotation distance is unchanged by composing on either side with the same rotation.
 * Each joint therefore adds at most its angular reach to the budget along the path.
 * A turn moves a tracked direction by at most twice its angle to the nearer
 * pole of the turn axis. A sequence adds these displacements by the triangle
 * inequality, since each intervening rotation preserves angular distance.
 */
function angularReach({ links, rig }: AutoMovieKinematicsClipFitting.IProps["rig"]): readonly (IReach | null)[] {
  const reach: (IReach | null)[] = [null];
  const limit = ({ range }: IAutoMovieRigFreedom): number => range === null
    ? Math.PI
    : AutoMovieGeometryMath.radians(Math.min(180, Math.max(Math.abs(range.least), Math.abs(range.most))));
  for (let link = 1; link < links.length; ++link) {
    const { parent, joint } = links[link]!;
    const prior = reach[parent];
    if (parent !== 0 && !prior) {
      reach.push(null);
      continue;
    }
    const { frame, motion } = rig.joints![joint]!;
    let rotation = prior ? AutoMovieGeometryQuaternion.multiply(prior.rotation, frame.rotation) : frame.rotation;
    let angle = prior?.angle ?? 0;
    let spread = prior?.spread ?? 0;
    let crossing = carryCrossing(prior?.crossing ?? null, frame.rotation);
    let axis = prior?.axis
      ? AutoMovieGeometryQuaternion.rotateVector(AutoMovieGeometryQuaternion.inverse(frame.rotation), prior.axis)
      : null;
    const include = (direction: IAutoMovieVector3, size: number): void => {
      if (size === 0) return;
      const next = AutoMovieGeometryVector3.normalize(direction);
      const { cross, dot, length } = AutoMovieGeometryVector3;
      const displacement = (unit: IAutoMovieVector3): number => Math.min(size, BOUND_ROUNDING +
        2 * AutoMovieGeometryMath.atan2(length(cross(unit, next)), Math.abs(dot(unit, next))));
      const tilt = axis === null ? size : displacement(axis);
      // The first part of the chain moves the earlier axis by at most
      // spread, even in reverse. The new turn leaves its own axis fixed.
      if (crossing) crossing = { ...crossing, spread: crossing.spread + displacement(crossing.after) };
      if (axis && spread < Math.PI && (!crossing || spread < crossing.spread))
        crossing = { before: axis, after: next, angle: directionAngle(axis, next), spread };
      if (angle < spread + tilt) {
        axis = next;
        spread = angle;
      } else spread += tilt;
      angle += size;
    };
    if (motion.type === "axes") {
      for (const freedom of motion.axes) {
        if (freedom.motion !== "turn") continue;
        const { direction, range } = freedom;
        if (range === null || range.most - range.least >= 360 || range.most === -range.least) {
          include(direction, limit(freedom));
          continue;
        }
        // Compose the centre before the residual turn about the same axis.
        // The tracked axis of the preceding turns is now in this new frame.
        const middle = range.least + (range.most - range.least) / 2;
        const centre = turnAbout(AutoMovieGeometryVector3.normalize(direction), AutoMovieGeometryMath.radians(middle));
        rotation = AutoMovieGeometryQuaternion.multiply(rotation, centre);
        crossing = carryCrossing(crossing, centre);
        if (axis !== null)
          axis = AutoMovieGeometryQuaternion.rotateVector(AutoMovieGeometryQuaternion.inverse(centre), axis);
        const radius = Math.max(range.most - middle, middle - range.least);
        include(direction, AutoMovieGeometryMath.radians(radius) + BOUND_ROUNDING * (1 + Math.abs(middle)));
      }
    } else {
      // The swing vector lies in the rectangle of its two component limits.
      const swing = Math.min(Math.PI, AutoMovieGeometryMath.hypot(limit(motion.x), limit(motion.y)));
      angle += swing;
      spread += swing;
      if (crossing) crossing = { ...crossing, spread: crossing.spread + swing };
      include(motion.axis, limit(motion.twist));
    }
    reach.push(spread < Math.PI || (crossing && crossing.spread < Math.PI)
      ? { rotation, angle, axis, spread, crossing }
      : null);
  }
  return reach;
}

interface IGapSpend extends IClipSpent {
  readonly uncertain?: boolean;
}

/** The absolute misses and the mapped frames used again if a range is active. */
interface IComparison {
  readonly misses: Float64Array;
  readonly other: Float64Array;
}

/** A gap with all that its verdict depends on. */
interface IKnownGap {
  readonly to: IClipFrame;
  readonly a: IClipRow;
  readonly b: IClipRow;

  /** The places and velocities of the ends at both samples. */
  readonly ways: readonly Float64Array[];

  readonly spent: IGapSpend | null;
}

function isSameGap(one: IKnownGap, other: IKnownGap): boolean {
  const isSame = (a: Float64Array, b: Float64Array): boolean => a.every((value, i) => Object.is(value, b[i]));
  return one.to === other.to &&
    isSame(one.a.numbers, other.a.numbers) && isSame(one.a.leaving, other.a.leaving) &&
    isSame(one.b.numbers, other.b.numbers) && isSame(one.b.arriving, other.b.arriving) &&
    one.ways.every((way, i) => isSame(way, other.ways[i]!));
}

/** Greatest way of a unit vector by a turn of some radians. */
function chordOf(radians: number): number {
  return 2 * AutoMovieGeometryMath.sin(radians / 2);
}

function turnOf(chord: number): number {
  return 2 * AutoMovieGeometryMath.asin(Math.min(1, chord / 2));
}
