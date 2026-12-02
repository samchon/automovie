import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineKeyframeSearch } from "../math/AutoMovieEngineKeyframeSearch";
import { AutoMovieEngineMath } from "../math/AutoMovieEngineMath";
import { AutoMovieEngineQuaternion } from "../math/AutoMovieEngineQuaternion";

/**
 * A curve through a channel's key values, read in closed form at any time: the
 * curve animation runtimes draw between keys, so a value is prepared only at
 * its keys and a read never solves or searches.
 *
 * A read finds its segment by binary search over the key times, with no state
 * carried between reads, as Godot's `Animation::_find` does on every read (Godot
 * 7c97c297793ce4711679491d34693a5719a79ebe, `scene/resources/animation.cpp`,
 * line 2399); so a time reads the same value in any reading order.
 *
 * A key takes one of three tangents, its `type`:
 *
 * - `stop`: the curve rests there, with a zero tangent. Use it for a hold's
 *   start or end, a resting contact's onset or release and an act's end. A
 *   segment that starts and ends at stops is the minimum-jerk quintic `10s^3 -
 *   15s^4 + 6s^5` between its values, the point-to-point movement of Flash and
 *   Hogan 1985, monotone with zero speed and acceleration at both ends.
 * - `velocity`: the curve passes the key at the rate it declares, such as a
 *   contact made at speed (a strike, a kick, a catch), whose velocity and
 *   segment timing the act takes from its study (Putnam 1993). This is the
 *   glTF 2.0 cubic-spline key, whose declared tangent is per second and is
 *   scaled by the segment's duration into the Hermite basis, as Godot's glTF
 *   importer evaluates it (`modules/gltf/gltf_document.cpp`, lines 4986-4997
 *   and 5075-5090).
 * - `pass`: the curve passes through with the modified Akima tangent: Godot's
 *   `makima_tangent` (`scene/resources/animation.cpp`, lines 2524-2531), `w1 =
 *   |m3 - m2| + |m3 + m2| / 2`, `w2 = |m1 - m0| + |m1 + m0| / 2`, tangent `(w1
 *   m1 + w2 m2) / (w1 + w2)`, the mean of `m1` and `m2` where both weights
 *   vanish, over the slopes of the two segments either side. The slopes beyond
 *   the first and last keys are extrapolated as `2 edge - next`
 *   (`akima_extrapolate`, lines 2519-2521). The modified Akima tangent
 *   overshoots less than a smooth spline's and stays flat where three or more
 *   adjacent keys share a value (Godot, `doc/classes/Animation.xml`, line 749).
 *
 * Every segment but one between two stops is the cubic Hermite through its
 * two keys with their tangents, in `makima_interpolate_in_time`'s basis
 * (`animation.cpp`, lines 2557-2560). A key's tangent comes from its own
 * declaration or its neighbours' values, never from another key's declared
 * tangent. A pass key's tangent is then limited so no segment between
 * monotone keys turns back (Fritsch and Carlson 1980, SIAM J. Numer. Anal.
 * 17:238): zero where its sign differs from a segment's slope, and scaled so
 * the segment's two tangents over its slope, alpha and beta, keep alpha^2 +
 * beta^2 <= 9; a key between rising and falling segments therefore rests. A
 * declared rate that would turn a segment back is refused. The curve is C1 at
 * every key but a velocity key that declares a different rate leaving it.
 *
 * An angular channel (`IOptions.angle`) is unwrapped along the keys first, each
 * key taken the short way round from the one before, so the curve turns
 * through the smaller arc; its reads are that unwrapped angle, degrees.
 */
export namespace AutoMovieEngineMotionKeyCurve {
  /**
   * One key of a channel, by the tangent the curve takes there.
   */
  export type IKey = IPassKey | IStopKey | IVelocityKey;

  /**
   * A key the curve passes through with the modified Akima tangent of its
   * neighbours' values: an intermediate pose of a movement that does not rest.
   */
  export interface IPassKey extends IKeyBase {
    /** Discriminant. */
    type: "pass";
  }

  /**
   * A key where the curve rests, with a zero tangent: a hold's start or end, a
   * resting contact's onset or release, or an act's end.
   */
  export interface IStopKey extends IKeyBase {
    /** Discriminant. */
    type: "stop";
  }

  /**
   * A key the curve passes at a declared rate: a contact made at speed, whose
   * velocity the act takes from its study.
   */
  export interface IVelocityKey extends IKeyBase {
    /** Discriminant. */
    type: "velocity";

    /**
     * The channel's rate at the key, the caller's unit per second (degrees
     * per second for an angular channel): the curve's tangent arriving at the
     * key, and leaving it unless `after` says otherwise. It must keep both of
     * its segments monotone (`VelocityRefusal`).
     */
    velocity: number;

    /**
     * The rate leaving the key, where an impact or a release changes it, the
     * caller's unit per second; `velocity` is then the rate arriving, as a
     * glTF 2.0 cubic-spline key's in- and out-tangents are (Godot
     * `gltf_document.cpp`, lines 5086-5088). Absent, the curve leaves at
     * `velocity`.
     */
    after?: number;
  }

  /**
   * The time and value every key holds.
   */
  export interface IKeyBase {
    /**
     * Seconds, finite; strictly increasing along the keys.
     */
    time: number;

    /**
     * The channel's value at the key, finite, in the caller's unit (degrees for
     * an angular channel).
     */
    value: number;
  }

  /**
   * How a channel's values are read.
   */
  export interface IOptions {
    /**
     * Whether the values are angles in degrees, unwrapped along the keys the
     * short way round. Absent, they are plain numbers.
     */
    angle?: boolean;
  }

  /**
   * Prepare a channel's curve through its keys, once; each read then costs one
   * binary search over the key times and one polynomial.
   *
   * Throws when there is no key or when the key times do not strictly
   * increase. Merge two keys at one time
   * into one, or move the later one after the earlier. Throws a
   * `VelocityRefusal` when a declared rate would turn the curve back between
   * its key and a neighbour.
   *
   * @param keys The keys, at least one, their times strictly increasing.
   * @param options Whether the channel is angular.
   * @returns The value at a second: the first key's before it (and for a NaN
   *   second), the last key's after it, and the curve between; and its `rate`.
   *   A read keeps no state, so a time reads the same value in any reading
   *   order.
   */
  export function prepare(
    keys: readonly IKey[],
    options: IOptions = {},
  ): IPrepared {
    if (keys.length === 0) throw new Error("a key curve needs a key");
    const times: number[] = keys.map((key: IKey): number => key.time);
    const values: number[] = [];
    for (let k: number = 0; k < keys.length; ++k) {
      const key: IKey = keys[k]!;
      if (k > 0 && !(key.time > times[k - 1]!))
        throw new Error("a key curve's key times must strictly increase");
      values.push(
        k === 0 || options.angle !== true
          ? key.value
          : values[k - 1]! +
              AutoMovieEngineMath.shortestDegrees(
                key.value - keys[k - 1]!.value,
              ),
      );
    }
    const n: number = keys.length;
    if (n === 1) {
      const only: number = values[0]!;
      return Object.assign((): number => only, { rate: (): number => 0 });
    }

    // The segments' slopes, extended by two Akima slopes either side.
    const slopes: number[] = [];
    for (let i: number = 0; i < n - 1; ++i)
      slopes.push((values[i + 1]! - values[i]!) / (times[i + 1]! - times[i]!));
    const first: number = slopes[0]!;
    const before: number =
      slopes.length > 1 ? extrapolate(first, slopes[1]!) : first;
    const beforeBefore: number = extrapolate(before, first);
    const last: number = slopes[slopes.length - 1]!;
    const after: number =
      slopes.length > 1 ? extrapolate(last, slopes[slopes.length - 2]!) : last;
    const afterAfter: number = extrapolate(after, last);
    const extended: number[] = [
      beforeBefore,
      before,
      ...slopes,
      after,
      afterAfter,
    ];
    // Each key's tangent arriving and leaving: zero at a stop, the declared
    // rates at a velocity key, else from the slopes of segments k - 2 .. k + 1,
    // slope i of the keys being `extended[i + 2]`.
    const arriving: number[] = [];
    const leaving: number[] = [];
    for (let k: number = 0; k < n; ++k) {
      const key: IKey = keys[k]!;
      const tangent: number =
        key.type === "stop"
          ? 0
          : key.type === "velocity"
            ? key.velocity
            : makima(
                extended[k]!,
                extended[k + 1]!,
                extended[k + 2]!,
                extended[k + 3]!,
              );
      arriving.push(tangent);
      leaving.push(
        key.type === "velocity" ? (key.after ?? key.velocity) : tangent,
      );
    }

    // Fritsch and Carlson 1980 (SIAM J. Numer. Anal. 17:238, steps 3 to 5):
    // a pass key's tangent against a segment's slope is turned to zero where
    // its sign differs, and a segment's tangent pair (alpha, beta) is scaled
    // into alpha^2 + beta^2 <= 9, inside the monotone region, so no segment
    // between monotone keys overshoots. Stops and declared rates are kept.
    for (let i: number = 0; i < n - 1; ++i) {
      const free0: boolean = keys[i]!.type === "pass";
      const free1: boolean = keys[i + 1]!.type === "pass";
      const delta: number = slopes[i]!;
      // A pass key's one tangent, arriving and leaving alike.
      if (delta === 0) {
        if (free0) leaving[i] = arriving[i] = 0;
        if (free1) leaving[i + 1] = arriving[i + 1] = 0;
        continue;
      }
      let alpha: number = leaving[i]! / delta;
      let beta: number = arriving[i + 1]! / delta;
      if (free0 && alpha < 0) alpha = 0;
      if (free1 && beta < 0) beta = 0;
      const squared: number = alpha * alpha + beta * beta;
      if (squared > 9) {
        if (free0 && free1) {
          const tau: number = 3 / Math.sqrt(squared);
          alpha *= tau;
          beta *= tau;
        } else if (free0) alpha = Math.sqrt(Math.max(0, 9 - beta * beta));
        else if (free1) beta = Math.sqrt(Math.max(0, 9 - alpha * alpha));
      }
      if (free0) leaving[i] = arriving[i] = alpha * delta;
      if (free1) leaving[i + 1] = arriving[i + 1] = beta * delta;
    }

    // A declared rate that leaves an adjacent segment out of the monotone
    // region (Fritsch and Carlson, Lemma 2) is refused with the rates that
    // certainly keep both of its segments monotone: 0 to 3 times each
    // segment's slope (their box [0, 3]^2 lies inside the region).
    for (let k: number = 0; k < n; ++k) {
      if (keys[k]!.type !== "velocity") continue;
      const sides: number[] = [];
      if (k > 0) sides.push(k - 1);
      if (k < n - 1) sides.push(k);
      for (const i of sides)
        if (!monotone(slopes[i]!, leaving[i]!, arriving[i + 1]!)) {
          let min: number = -Infinity;
          let max: number = Infinity;
          for (const j of sides) {
            const low: number = Math.min(0, 3 * slopes[j]!);
            const high: number = Math.max(0, 3 * slopes[j]!);
            min = Math.max(min, low);
            max = Math.min(max, high);
          }
          throw new VelocityRefusal(k, min, max);
        }
    }
    const segments: IPrepared[] = slopes.map((_: number, k: number): IPrepared =>
      keys[k]!.type === "stop" && keys[k + 1]!.type === "stop"
        ? prepareRest(
            times[k]!,
            times[k + 1]! - times[k]!,
            values[k]!,
            values[k + 1]!,
          )
        : prepareHermite(
            times[k]!,
            times[k + 1]! - times[k]!,
            values[k]!,
            values[k + 1]!,
            leaving[k]!,
            arriving[k + 1]!,
          ),
    );
    const start: number = times[0]!;
    const end: number = times[n - 1]!;
    const firstValue: number = values[0]!;
    const lastValue: number = values[n - 1]!;
    const segmentOf: (t: number) => number =
      AutoMovieEngineKeyframeSearch.prepareSegment(
        n,
        (index: number): number => times[index]!,
        "next",
      );
    return Object.assign(
      (t: number): number => {
        if (!(t > start)) return firstValue;
        if (!(t < end)) return lastValue;
        return segments[segmentOf(t)]!(t);
      },
      {
        rate: (t: number): number =>
          t > start && t < end ? segments[segmentOf(t)]!.rate(t) : 0,
      },
    );
  }

  /*
   * A segment between two stops: the minimum-jerk quintic from the second
   * `start` over `h` seconds.
   */
  function prepareRest(
    start: number,
    h: number,
    from: number,
    to: number,
  ): IPrepared {
    const travel: number = to - from;
    return Object.assign(
      (t: number): number => {
        const u: number = (t - start) / h;
        const u3: number = u * u * u;
        return from + travel * (u3 * (10 + u * (-15 + 6 * u)));
      },
      {
        rate: (t: number): number => {
          const u: number = (t - start) / h;
          const w: number = u * (1 - u);
          return (travel * 30 * w * w) / h;
        },
      },
    );
  }

  /*
   * The cubic Hermite from the second `start` over `h` seconds, its tangents
   * per second.
   */
  function prepareHermite(
    start: number,
    h: number,
    from: number,
    to: number,
    leaving: number,
    arriving: number,
  ): IPrepared {
    return Object.assign(
      (t: number): number => {
        const u: number = (t - start) / h;
        const u2: number = u * u;
        const u3: number = u2 * u;
        return (
          (2 * u3 - 3 * u2 + 1) * from +
          (u3 - 2 * u2 + u) * h * leaving +
          (-2 * u3 + 3 * u2) * to +
          (u3 - u2) * h * arriving
        );
      },
      {
        rate: (t: number): number => {
          const u: number = (t - start) / h;
          const u2: number = u * u;
          return (
            ((6 * u2 - 6 * u) * from +
              (3 * u2 - 4 * u + 1) * h * leaving +
              (-6 * u2 + 6 * u) * to +
              (3 * u2 - 2 * u) * h * arriving) /
            h
          );
        },
      },
    );
  }

  /**
   * A prepared channel: its value at a second, and `rate`, its rate at a
   * second in the channel's unit per second (zero outside the keys; at a key's
   * own second, the rate leaving it).
   */
  export interface IPrepared {
    /**
     * Read the channel's value.
     *
     * @param t The second, finite.
     * @returns The value: the first key's before it, the last key's after it.
     */
    (t: number): number;

    /**
     * Read the channel's rate.
     *
     * @param t The second, finite.
     * @returns The rate in the channel's unit per second: zero outside the
     *   keys; at a key's own second, the rate leaving it.
     */
    rate: (t: number) => number;
  }

  /**
   * One key of a vector channel, such as an effector's position: the same
   * three kinds as a scalar key, with a vector value and vector rates.
   */
  export type IVectorKey = IVectorPassKey | IVectorStopKey | IVectorVelocityKey;

  /** A vector key the curve passes with Akima tangents, as a pass key does. */
  export interface IVectorPassKey extends IVectorKeyBase {
    /** Discriminant. */
    type: "pass";
  }

  /** A vector key the curve comes to rest on, as a stop key does. */
  export interface IVectorStopKey extends IVectorKeyBase {
    /** Discriminant. */
    type: "stop";
  }

  /**
   * A vector key the curve passes at declared rates, per axis.
   */
  export interface IVectorVelocityKey extends IVectorKeyBase {
    /** Discriminant. */
    type: "velocity";

    /** The rate arriving at the key, the caller's unit per second. */
    velocity: IAutoMovieVector3;

    /** The rate leaving it; absent, `velocity`. */
    after?: IAutoMovieVector3;
  }

  /**
   * The time and value every vector key holds.
   */
  export interface IVectorKeyBase {
    /** Seconds, finite; strictly increasing along the keys. */
    time: number;

    /** The channel's value at the key, in the caller's unit. */
    value: IAutoMovieVector3;
  }

  /**
   * A prepared vector channel: its value at a second and its rate.
   */
  export interface IPreparedVector {
    /**
     * Read the channel's value.
     *
     * @param t The second, finite.
     * @returns A fresh vector: the first key's before it, the last key's after
     *   it.
     */
    (t: number): IAutoMovieVector3;

    /**
     * Read the channel's rate.
     *
     * @param t The second, finite.
     * @returns A fresh vector in the channel's unit per second: zero outside
     *   the keys; at a key's own second, the rate leaving it.
     */
    rate: (t: number) => IAutoMovieVector3;
  }

  /**
   * One key of a rotation channel, such as a held prop's attitude.
   */
  export interface IRotationKey {
    /**
     * `stop` where the rotation rests, `pass` where it turns on through.
     */
    type: "pass" | "stop";

    /** Seconds, finite; strictly increasing along the keys. */
    time: number;

    /** The rotation at the key, a unit quaternion. */
    value: IAutoMovieQuaternion;
  }

  /**
   * Prepare a rotation channel through its keys. A segment between two stops
   * turns along the shortest arc on the minimum-jerk share, resting at both
   * ends, as the scalar stops do. Any other segment is Godot's spherical cubic
   * in time: the four neighbouring keys' rotations, taken the short way round,
   * read as rotation vectors about the segment's slerp at the same share and
   * interpolated there by the Barry-Goldman cubic in time (Godot
   * 7c97c297793ce4711679491d34693a5719a79ebe, `core/math/quaternion.cpp`,
   * `spherical_cubic_interpolate_in_time`, line 236, and
   * `core/math/math_funcs.h`, `cubic_interpolate_in_time`). A read finds its
   * segment by binary search and keeps no state.
   *
   * @param keys The keys, at least one, their times strictly increasing.
   * @returns The rotation at a second, a fresh unit quaternion: the first
   *   key's before it, the last key's after it.
   */
  export function prepareRotation(
    keys: readonly IRotationKey[],
  ): (t: number) => IAutoMovieQuaternion {
    if (keys.length === 0) throw new Error("a key curve needs a key");
    for (let k: number = 1; k < keys.length; ++k)
      if (!(keys[k]!.time > keys[k - 1]!.time))
        throw new Error("a key curve's key times must strictly increase");
    const n: number = keys.length;
    // Each key on the same side of the sphere as the one before.
    const values: IAutoMovieQuaternion[] = [];
    for (let k: number = 0; k < n; ++k) {
      const q: IAutoMovieQuaternion = AutoMovieEngineQuaternion.normalize(
        keys[k]!.value,
      );
      const before: IAutoMovieQuaternion | undefined = values[k - 1];
      values.push(
        before !== undefined && AutoMovieEngineQuaternion.dot(before, q) < 0
          ? negated(q)
          : q,
      );
    }
    // The values held before the first key and after the last.
    const firstValue: IAutoMovieQuaternion = values[0]!;
    if (n === 1) return (): IAutoMovieQuaternion => ({ ...firstValue });
    const lastValue: IAutoMovieQuaternion = values[n - 1]!;
    const segments: ((t: number) => IAutoMovieQuaternion)[] = [];
    for (let k: number = 0; k < n - 1; ++k) {
      const start: number = keys[k]!.time;
      const span: number = keys[k + 1]!.time - start;
      segments.push(
        keys[k]!.type === "stop" && keys[k + 1]!.type === "stop"
          ? prepareTurn(start, span, values[k]!, values[k + 1]!)
          : prepareSpherical(
              start,
              span,
              k > 0 ? keys[k - 1]!.time - start : 0,
              k + 1 < n - 1 ? keys[k + 2]!.time - start : span,
              k > 0 ? values[k - 1]! : values[k]!,
              values[k]!,
              values[k + 1]!,
              k + 1 < n - 1 ? values[k + 2]! : values[k + 1]!,
            ),
      );
    }
    const start: number = keys[0]!.time;
    const end: number = keys[n - 1]!.time;
    const segmentOf: (t: number) => number =
      AutoMovieEngineKeyframeSearch.prepareSegment(
        n,
        (index: number): number => keys[index]!.time,
        "next",
      );
    return (t: number): IAutoMovieQuaternion => {
      if (!(t > start)) return { ...firstValue };
      if (!(t < end)) return { ...lastValue };
      return segments[segmentOf(t)]!(t);
    };
  }

  /*
   * A rotation segment between two stops: the shortest arc on the minimum-jerk
   * share, from the second `start` over `span` seconds.
   */
  function prepareTurn(
    start: number,
    span: number,
    from: IAutoMovieQuaternion,
    to: IAutoMovieQuaternion,
  ): (t: number) => IAutoMovieQuaternion {
    const arc: (ratio: number) => IAutoMovieQuaternion =
      AutoMovieEngineQuaternion.prepareSlerp(from, to);
    return (t: number): IAutoMovieQuaternion => {
      const u: number = (t - start) / span;
      const u3: number = u * u * u;
      return arc(u3 * (10 + u * (-15 + 6 * u)));
    };
  }

  /*
   * A rotation segment through a pass key: Godot's spherical cubic in time, its
   * neighbours `preT` seconds before the segment's start and `postT` after it.
   */
  function prepareSpherical(
    start: number,
    span: number,
    preT: number,
    postT: number,
    pre: IAutoMovieQuaternion,
    from: IAutoMovieQuaternion,
    to: IAutoMovieQuaternion,
    post: IAutoMovieQuaternion,
  ): (t: number) => IAutoMovieQuaternion {
    const cubic: IBarryGoldman = prepareBarryGoldman(span, preT, postT);
    const arc: (ratio: number) => IAutoMovieQuaternion =
      AutoMovieEngineQuaternion.prepareSlerp(from, to);
    return (t: number): IAutoMovieQuaternion => {
      const u: number = (t - start) / span;
      const blend: IAutoMovieQuaternion = arc(u);
      const inverse: IAutoMovieQuaternion =
        AutoMovieEngineQuaternion.inverse(blend);
      const a: IAutoMovieVector3 = quaternionLog(
        AutoMovieEngineQuaternion.multiply(inverse, from),
      );
      const b: IAutoMovieVector3 = quaternionLog(
        AutoMovieEngineQuaternion.multiply(inverse, to),
      );
      const p: IAutoMovieVector3 = quaternionLog(
        AutoMovieEngineQuaternion.multiply(inverse, pre),
      );
      const q: IAutoMovieVector3 = quaternionLog(
        AutoMovieEngineQuaternion.multiply(inverse, post),
      );
      const local: number = u * span;
      return AutoMovieEngineQuaternion.normalize(
        AutoMovieEngineQuaternion.multiply(
          blend,
          quaternionExp({
            x: cubic(a.x, b.x, p.x, q.x, local),
            y: cubic(a.y, b.y, p.y, q.y, local),
            z: cubic(a.z, b.z, p.z, q.z, local),
          }),
        ),
      );
    };
  }

  /*
   * A prepared `cubic_interpolate_in_time`, read at the segment's own second.
   */
  type IBarryGoldman = (
    from: number,
    to: number,
    pre: number,
    post: number,
    t: number,
  ) => number;

  /*
   * Godot's `cubic_interpolate_in_time` (Barry-Goldman), at second `t` of a
   * segment from 0 to `toT` with its neighbours at `preT` (not positive) and
   * `postT` (not less than `toT`).
   */
  function prepareBarryGoldman(
    toT: number,
    preT: number,
    postT: number,
  ): IBarryGoldman {
    const beyond: number = postT - toT;
    const behind: number = toT - preT;
    return (
      from: number,
      to: number,
      pre: number,
      post: number,
      t: number,
    ): number => {
      const u: number = toT === 0 ? 0.5 : t / toT;
      const a1: number = lerp(pre, from, preT === 0 ? 0 : (t - preT) / -preT);
      const a2: number = lerp(from, to, u);
      const a3: number = lerp(to, post, beyond === 0 ? 1 : (t - toT) / beyond);
      const b1: number = lerp(a1, a2, behind === 0 ? 0 : (t - preT) / behind);
      const b2: number = lerp(a2, a3, postT === 0 ? 1 : t / postT);
      return lerp(b1, b2, u);
    };
  }

  function lerp(a: number, b: number, w: number): number {
    return a + (b - a) * w;
  }

  /*
   * A unit quaternion's rotation vector, its axis times its angle (Godot
   * `Quaternion::log`), the short way round.
   */
  function quaternionLog(q: IAutoMovieQuaternion): IAutoMovieVector3 {
    const r: IAutoMovieQuaternion = q.w < 0 ? negated(q) : q;
    const length: number = Math.hypot(r.x, r.y, r.z);
    if (length === 0) return { x: 0, y: 0, z: 0 };
    const angle: number = 2 * Math.atan2(length, r.w);
    return {
      x: (r.x / length) * angle,
      y: (r.y / length) * angle,
      z: (r.z / length) * angle,
    };
  }

  /*
   * The unit quaternion of a rotation vector (Godot `Quaternion::exp`).
   */
  function quaternionExp(v: IAutoMovieVector3): IAutoMovieQuaternion {
    const angle: number = Math.hypot(v.x, v.y, v.z);
    if (angle === 0) return { x: 0, y: 0, z: 0, w: 1 };
    const half: number = Math.sin(angle / 2) / angle;
    return {
      x: v.x * half,
      y: v.y * half,
      z: v.z * half,
      w: Math.cos(angle / 2),
    };
  }

  /*
   * A quaternion's negation, the same rotation.
   */
  function negated(q: IAutoMovieQuaternion): IAutoMovieQuaternion {
    return { x: -q.x, y: -q.y, z: -q.z, w: -q.w };
  }

  /**
   * Prepare a vector channel through its keys: each axis is the scalar curve
   * of `prepare` through that axis's values, so two stop keys move the vector
   * along the straight line between them on the minimum-jerk quintic, as
   * Godot's vector tracks interpolate per component (Godot
   * 7c97c297793ce4711679491d34693a5719a79ebe, `core/math/vector3.h`, line 311).
   * Refusals are `prepare`'s, read on the axis that fails.
   *
   * @param keys The keys, at least one, their times strictly increasing.
   * @returns The value at a second and its rate, per axis as `prepare` reads.
   */
  export function prepareVector(keys: readonly IVectorKey[]): IPreparedVector {
    const [x, y, z]: IPrepared[] = (["x", "y", "z"] as const).map(
      (axis: "x" | "y" | "z"): IPrepared =>
        prepare(
          keys.map(
            (key: IVectorKey): IKey =>
              key.type === "velocity"
                ? {
                    type: "velocity",
                    time: key.time,
                    value: key.value[axis],
                    velocity: key.velocity[axis],
                    ...(key.after === undefined
                      ? {}
                      : { after: key.after[axis] }),
                  }
                : { type: key.type, time: key.time, value: key.value[axis] },
          ),
        ),
    );
    return Object.assign(
      (t: number): IAutoMovieVector3 => ({ x: x!(t), y: y!(t), z: z!(t) }),
      {
        rate: (t: number): IAutoMovieVector3 => ({
          x: x!.rate(t),
          y: y!.rate(t),
          z: z!.rate(t),
        }),
      },
    );
  }

  /**
   * The refusal of a declared rate that would make the curve turn back
   * between its key and a neighbour: an out-and-back on monotone keys. Lower
   * the rate into `min` to `max`, which certainly keeps both of its segments
   * monotone, or add a key where the motion turns.
   */
  export class VelocityRefusal extends Error {
    /**
     * @param key The refused key's index.
     * @param min The least rate certainly kept, the channel's unit per second.
     * @param max The greatest.
     */
    public constructor(
      public readonly key: number,
      public readonly min: number,
      public readonly max: number,
    ) {
      super(
        `a key curve's velocity key ${key} turns the curve back between keys; fix: declare a rate from ${min} to ${max}, or add a key where the motion turns`,
      );
    }
  }

  /*
   * Whether a cubic Hermite segment of slope `delta` with end tangents `m0`
   * and `m1` is monotone: Fritsch and Carlson 1980, Lemma 2, with alpha and
   * beta the tangents over the slope. A flat segment is monotone only with
   * flat tangents.
   */
  function monotone(delta: number, m0: number, m1: number): boolean {
    if (delta === 0) return m0 === 0 && m1 === 0;
    const alpha: number = m0 / delta;
    const beta: number = m1 / delta;
    if (alpha < 0 || beta < 0) return false;
    if (alpha + beta - 2 <= 0) return true;
    if (2 * alpha + beta - 3 <= 0 || alpha + 2 * beta - 3 <= 0) return true;
    const t: number = 2 * alpha + beta - 3;
    return alpha - (t * t) / (3 * (alpha + beta - 2)) >= 0;
  }
  /*
   * The modified Akima tangent of a key from the slopes of the two segments
   * before it (`m0`, `m1`) and the two after it (`m2`, `m3`): Godot
   * `makima_tangent` (`scene/resources/animation.cpp`, lines 2524-2531).
   */
  function makima(m0: number, m1: number, m2: number, m3: number): number {
    const w1: number = Math.abs(m3 - m2) + Math.abs(m3 + m2) * 0.5;
    const w2: number = Math.abs(m1 - m0) + Math.abs(m1 + m0) * 0.5;
    if (w1 + w2 === 0) return (m1 + m2) * 0.5;
    return (w1 * m1 + w2 * m2) / (w1 + w2);
  }

  /*
   * The slope beyond an end, Akima's extrapolation: Godot `akima_extrapolate`
   * (`scene/resources/animation.cpp`, lines 2519-2521).
   */
  function extrapolate(edge: number, next: number): number {
    return 2 * edge - next;
  }
}
