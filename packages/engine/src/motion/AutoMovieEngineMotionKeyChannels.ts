import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { pendingKernel } from "../internal/pendingKernel";
import type { IAutoMovieEnginePrepared } from "./IAutoMovieEnginePrepared";
import type { IAutoMovieEngineRefusal } from "./IAutoMovieEngineRefusal";
import type { IAutoMovieEngineMotionKeyChannelRotation } from "./IAutoMovieEngineMotionKeyChannelRotation";
import type { IAutoMovieEngineMotionKeyChannelScalar } from "./IAutoMovieEngineMotionKeyChannelScalar";
import type { IAutoMovieEngineMotionKeyChannelVector } from "./IAutoMovieEngineMotionKeyChannelVector";

/**
 * Several channels on one set of key times, read by second and bounded per
 * segment without sampling.
 *
 * Use it for an act's joints, hand path and root together. For one channel
 * alone use `AutoMovieEngineMotionKeyCurve`, whose reads these equal.
 *
 * Skill and seed change nothing here.
 */
export namespace AutoMovieEngineMotionKeyChannels {
  /** One channel, by its value's kind. */
  export type IChannel =
    | IAutoMovieEngineMotionKeyChannelScalar
    | IAutoMovieEngineMotionKeyChannelVector
    | IAutoMovieEngineMotionKeyChannelRotation;

  /** The shared key times and the channels on them. */
  export interface IProps {
    /** Seconds, at least one, strictly increasing. */
    times: readonly number[];

    /** The channels by name, each with one key per time. */
    channels: Readonly<Record<string, IChannel>>;
  }

  /** A scalar's range over a segment. */
  export interface IRange {
    /** The least value, in the channel's unit. */
    low: number;

    /** The greatest value, in the channel's unit. */
    high: number;
  }

  /** A vector's box over a segment. */
  export interface IBox {
    /** The least corner. */
    low: IAutoMovieVector3;

    /** The greatest corner. */
    high: IAutoMovieVector3;
  }

  /** Channels prepared once. */
  export interface IPrepared {
    /** The key times, seconds. */
    times: readonly number[];

    /** A scalar channel's value at a second. */
    scalar: (channel: string, seconds: number) => number;

    /** A vector channel's value at a second. */
    vector: (channel: string, seconds: number) => IAutoMovieVector3;

    /** A rotation channel's value at a second. */
    rotation: (channel: string, seconds: number) => IAutoMovieQuaternion;

    /** A scalar channel's rate at a second, its unit per second. */
    scalarRate: (channel: string, seconds: number) => number;

    /** A vector channel's rate at a second, its unit per second. */
    vectorRate: (channel: string, seconds: number) => IAutoMovieVector3;

    /** A rotation channel's angular velocity at a second, radians per second. */
    rotationRate: (channel: string, seconds: number) => IAutoMovieVector3;

    /**
     * A channel's greatest speed over a segment, its unit per second, degrees
     * per second for a rotation.
     */
    peak: (channel: string, segment: number) => number;

    /** Bounds of a scalar channel over a segment, from its Bernstein points. */
    range: (channel: string, segment: number) => IRange;

    /** Bounds of a vector channel over a segment, from its Bernstein points. */
    box: (channel: string, segment: number) => IBox;

    /**
     * Whether a scalar channel stays in a range over a segment, subdivided
     * once before it answers false.
     */
    within: (channel: string, segment: number, range: IRange) => boolean;

    /**
     * Bounds how far a point offset from a moving frame travels over a
     * segment, metres: translation peak plus rotation peak times the offset.
     */
    travel: (
      translation: string,
      rotation: string,
      radius: number,
      segment: number,
    ) => number;
  }

  /** Why channels are refused. */
  export type RefusalKind = "times" | "count" | "velocity";

  /**
   * Prepares channels once, so a read costs one binary search and one
   * polynomial per channel.
   *
   * `peak`, `range`, `box`, `within` and `travel` are closed forms over segment
   * `i`, from `times[i]` to `times[i + 1]`. Use `within` for joint limits
   * between keys and `travel` to certify clearance.
   *
   * Follows Godot 7c97c29, `scene/resources/animation.cpp`, MIT, for the reads.
   * The bounds follow drake a09e193, `kinematic_trajectory_optimization.cc`,
   * `AddPositionBounds`, and fcl ae86ecd, `spline_motion-inl.h`,
   * `computeTBound`, both BSD-3.
   *
   * @param props The key times and channels.
   * @returns The channels, or a refusal: `times` (axis `times[i]`) that do not
   *   increase: merge or move the key; `count` (axis `channels.<name>`) without
   *   one key per time: add the missing keys; `velocity` (axis
   *   `channels.<name>.keys[i]`) for a rate that turns a segment back: use one
   *   in `feasible`, or add a key there.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function prepare(
    props: IProps,
  ): IAutoMovieEnginePrepared<IPrepared> | IAutoMovieEngineRefusal<RefusalKind> {
    return pendingKernel("AutoMovieEngineMotionKeyChannels.prepare", [props]);
  }
}
