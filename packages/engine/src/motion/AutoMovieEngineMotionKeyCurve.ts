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
 * tangent. The curve is C1 at every key.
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
     * per second for an angular channel): the curve's tangent on both sides
     * of the key.
     */
    velocity: number;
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
   * Throws when there is no key, when a key's time or value is not finite, or
   * when the key times do not strictly increase. Merge two keys at one time
   * into one, or move the later one after the earlier.
   *
   * @param keys The keys, at least one, their times strictly increasing.
   * @param options Whether the channel is angular.
   * @returns The value at a second: the first key's before it, the last key's
   *   after it, and the curve between. A read keeps no state, so a time reads
   *   the same value in any reading order.
   */
  export function prepare(
    keys: readonly IKey[],
    options: IOptions = {},
  ): (time: number) => number {
    if (keys.length === 0) throw new Error("a key curve needs a key");
    const times: number[] = keys.map((key: IKey): number => key.time);
    const values: number[] = [];
    for (let k: number = 0; k < keys.length; ++k) {
      const key: IKey = keys[k]!;
      if (!Number.isFinite(key.time) || !Number.isFinite(key.value))
        throw new Error("a key curve's keys must be finite");
      if (k > 0 && !(key.time > times[k - 1]!))
        throw new Error("a key curve's key times must strictly increase");
      values.push(
        k === 0 || options.angle !== true
          ? key.value
          : values[k - 1]! + shortest(key.value - keys[k - 1]!.value),
      );
    }
    const n: number = keys.length;
    if (n === 1) {
      const only: number = values[0]!;
      return (): number => only;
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
    // Key k's tangent: zero at a stop, the declared rate at a velocity key,
    // else from the slopes of segments k - 2 .. k + 1, slope i of the keys
    // being `extended[i + 2]`.
    const tangents: number[] = keys.map((key: IKey, k: number): number =>
      key.type === "stop"
        ? 0
        : key.type === "velocity"
          ? key.velocity
          : makima(
              extended[k]!,
              extended[k + 1]!,
              extended[k + 2]!,
              extended[k + 3]!,
            ),
    );
    const stops: boolean[] = keys.map(
      (key: IKey): boolean => key.type === "stop",
    );

    return (time: number): number => {
      if (!(time > times[0]!)) return values[0]!;
      if (!(time < times[n - 1]!)) return values[n - 1]!;
      let low: number = 0;
      let high: number = n - 1;
      while (high - low > 1) {
        const middle: number = (low + high) >> 1;
        if (times[middle]! <= time) low = middle;
        else high = middle;
      }
      const h: number = times[high]! - times[low]!;
      const s: number = (time - times[low]!) / h;
      const from: number = values[low]!;
      const to: number = values[high]!;
      if (stops[low]! && stops[high]!) {
        const s3: number = s * s * s;
        return from + (to - from) * (s3 * (10 + s * (-15 + 6 * s)));
      }
      const s2: number = s * s;
      const s3: number = s2 * s;
      return (
        (2 * s3 - 3 * s2 + 1) * from +
        (s3 - 2 * s2 + s) * h * tangents[low]! +
        (-2 * s3 + 3 * s2) * to +
        (s3 - s2) * h * tangents[high]!
      );
    };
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

  /*
   * An angle difference taken the short way round, degrees in (-180, 180].
   */
  function shortest(degrees: number): number {
    const wrapped: number = degrees - 360 * Math.round(degrees / 360);
    return wrapped === -180 ? 180 : wrapped;
  }
}
