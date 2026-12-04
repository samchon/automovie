import type {
  IAutoMovieMotionInterval,
  IAutoMovieMotionPreparationSuccess,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IAutoMovieEngineRefusal } from "./IAutoMovieEngineRefusal";
import { prepareMotionKeyClock } from "../internal/keyframes/prepareMotionKeyClock";
import { prepareMotionKeyRotation } from "../internal/keyframes/prepareMotionKeyRotation";
import {
  type IMotionKeySourcePaths,
  prepareMotionKeyScalar,
  prepareMotionKeyVector,
} from "../internal/keyframes/prepareMotionKeySegments";

/**
 * Prepare monotone scalar and vector key curves and spherical rotation curves.
 *
 * A segment owns its start and excludes its end. At a key report its stored
 * value and select the incoming or outgoing segment's tangent. Outside the
 * clock hold the adjacent value with zero rate. Reads are order independent.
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
     * its segments monotone.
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

  /** Optional estimates for the prepared curve. */
  export interface IPeakOptions {
    /** Estimate each segment's speed peak. Defaults to true. */
    readonly peak?: boolean;
  }

  /** How a scalar channel's values are read. */
  export interface IOptions extends IPeakOptions {
    /**
     * Whether the values are angles in degrees, unwrapped along the keys the
     * short way round. Absent, they are plain numbers.
     */
    angle?: boolean;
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

  /** A value and its outgoing rate at one second. */
  export interface ISample<Value, Rate> {
    readonly value: Value;
    readonly rate: Rate;
  }

  /** Read a held value or either rate at a shared key. */
  export interface IRead<Value, Rate> {
    at(t: number): Value;
    rate(t: number): Rate;
    rateBefore(t: number): Rate;
    sample(t: number): ISample<Value, Rate>;
  }

  /** Closed range in the channel's units. */
  export interface IRange {
    readonly low: number;
    readonly high: number;
  }

  /** Closed coordinate bounds in the channel's units. */
  export interface IBox {
    readonly low: Readonly<IAutoMovieVector3>;
    readonly high: Readonly<IAutoMovieVector3>;
  }

  /** Half-open playback interval with a speed certificate on its closed span. */
  export interface ISegment extends IAutoMovieMotionInterval {
    readonly speedBound: number | undefined;
  }

  /** Scalar control hull and absolute speed bound. */
  export interface IScalarSegment extends ISegment {
    readonly range: IRange;
    readonly speedBound: number;
  }

  /** Vector control hull and Euclidean speed bound. */
  export interface IVectorSegment extends ISegment {
    readonly box: IBox;
    readonly speedBound: number;
  }

  /** Certification for a closed scalar range and for each segment. */
  export interface IWithin {
    readonly within: boolean;
    readonly segments: readonly boolean[];
  }

  /** Scalar playback and closed-segment proof data. */
  export interface IPrepared extends IRead<number, number> {
    readonly type: "scalar";
    readonly times: readonly number[];
    readonly segments: readonly IScalarSegment[];
    /** Read the stored absolute peak estimate, if proved. */
    peak(segment: number): number | undefined;
    /** Certify a closed range using the hull and at most one midpoint split. */
    within(range: IRange): IWithin;
  }

  /** Vector playback and closed-segment proof data. */
  export interface IPreparedVector extends IRead<
    IAutoMovieVector3,
    IAutoMovieVector3
  > {
    readonly type: "vector";
    readonly times: readonly number[];
    readonly segments: readonly IVectorSegment[];
    /** Read the stored Euclidean peak estimate, if proved. */
    peak(segment: number): number | undefined;
  }

  /** Rotation playback with parent-frame angular rates in radians per second. */
  export interface IPreparedRotation extends IRead<
    IAutoMovieQuaternion,
    IAutoMovieVector3 | undefined
  > {
    readonly type: "rotation";
    readonly times: readonly number[];
    readonly segments: readonly ISegment[];
    /** Read a stationary, stop-arc or certified two-key pass peak. */
    peak(segment: number): number | undefined;
  }

  /** Failed clock, authored tangent, or numeric domain. */
  export type RefusalKind = "times" | "velocity" | "domain";

  /** Prepare scalar playback, tangent admission and closed-segment proofs. */
  export function prepare(
    keys: readonly IKey[],
    options?: IOptions,
  ):
    | IAutoMovieMotionPreparationSuccess<IPrepared>
    | IAutoMovieEngineRefusal<RefusalKind> {
    const clock = prepareMotionKeyClock(
      keys.map((key: IKey): number => key.time),
      timePath,
      "keys.length",
      true,
    );
    if (!clock.success) return clock;
    const compiled = prepareMotionKeyScalar(
      clock.value,
      {
        type: "scalar",
        values: keys.map((key: IKey): number => key.value),
        interpolation: keys,
        ...(options?.angle === undefined ? {} : { angle: options.angle }),
      },
      paths,
      options?.peak ?? true,
    );
    return "success" in compiled
      ? compiled
      : { success: true, value: compiled.prepared };
  }

  /** Prepare vector playback on one clock and certify Euclidean speed. */
  export function prepareVector(
    keys: readonly IVectorKey[],
    options?: IPeakOptions,
  ):
    | IAutoMovieMotionPreparationSuccess<IPreparedVector>
    | IAutoMovieEngineRefusal<RefusalKind> {
    const clock = prepareMotionKeyClock(
      keys.map((key: IVectorKey): number => key.time),
      timePath,
      "keys.length",
      true,
    );
    if (!clock.success) return clock;
    const compiled = prepareMotionKeyVector(
      clock.value,
      {
        type: "vector",
        values: keys.map((key: IVectorKey): IAutoMovieVector3 => key.value),
        interpolation: keys,
      },
      paths,
      options?.peak ?? true,
    );
    return "success" in compiled
      ? compiled
      : { success: true, value: compiled.prepared };
  }

  /**
   * Prepare the signed stop arcs and the spherical cubic at pass segments.
   *
   * Pass segments with four identical signed controls are stationary.
   * A certified two-key pass exposes its rate, peak and speed bound.
   * Other moving pass segments expose value only. A stop segment keeps
   * its zero one-sided endpoint rate when its interior rate is out of range.
   */
  export function prepareRotation(
    keys: readonly IRotationKey[],
  ):
    | IAutoMovieMotionPreparationSuccess<IPreparedRotation>
    | IAutoMovieEngineRefusal<"times" | "domain"> {
    const clock = prepareMotionKeyClock(
      keys.map((key: IRotationKey): number => key.time),
      timePath,
      "keys.length",
      true,
    );
    if (!clock.success) return clock;
    const compiled = prepareMotionKeyRotation(
      clock.value,
      {
        type: "rotation",
        values: keys.map(
          (key: IRotationKey): IAutoMovieQuaternion => key.value,
        ),
        interpolation: keys,
      },
      paths,
    );
    return "success" in compiled
      ? compiled
      : { success: true, value: compiled.prepared };
  }

  function timePath(k: number): string {
    return `keys[${k}].time`;
  }

  const paths: IMotionKeySourcePaths = {
    value: (k: number): string => `keys[${k}].value`,
    interpolation: (k: number): string => `keys[${k}]`,
  };
}
