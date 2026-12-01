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

    /** The channels, each with one key per time; a read names one by its index. */
    channels: readonly IChannel[];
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

    /** Prepare a scalar channel's value by second. */
    scalar: (channel: number) => (t: number) => number;

    /** Prepare a vector channel's value by second. */
    vector: (channel: number) => (t: number) => IAutoMovieVector3;

    /** Prepare a rotation channel's value by second. */
    rotation: (channel: number) => (t: number) => IAutoMovieQuaternion;

    /** Prepare a scalar channel's rate by second, its unit per second. */
    scalarRate: (channel: number) => (t: number) => number;

    /** Prepare a vector channel's rate by second, its unit per second. */
    vectorRate: (channel: number) => (t: number) => IAutoMovieVector3;

    /**
     * Prepare a rotation channel's angular velocity by second, radians per
     * second.
     */
    rotationRate: (channel: number) => (t: number) => IAutoMovieVector3;

    /**
     * Prepare a channel's greatest speed by segment, its unit per second,
     * degrees per second for a rotation.
     */
    peak: (channel: number) => (segment: number) => number;

    /**
     * Prepare the bounds of a scalar channel by segment, from its Bernstein
     * points.
     */
    range: (channel: number) => (segment: number) => IRange;

    /**
     * Prepare the bounds of a vector channel by segment, from its Bernstein
     * points.
     */
    box: (channel: number) => (segment: number) => IBox;

    /**
     * Prepare whether a scalar channel stays in a range by segment, subdivided
     * once before it answers false.
     */
    within: (
      channel: number,
    ) => (segment: number, range: IRange) => boolean;

    /**
     * Prepare the bound of how far a point offset from a moving frame travels by
     * segment, metres: translation peak plus rotation peak times the offset.
     */
    travel: (
      translation: number,
      rotation: number,
      radius: number,
    ) => (segment: number) => number;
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
   *   increase: merge or move the key; `count` (axis `channels[i]`) without one
   *   key per time: add the missing keys; `velocity` (axis
   *   `channels[i].keys[k]`) for a rate that turns a segment back: use one in
   *   `feasible`, or add a key there.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function prepare(
    props: IProps,
  ): IAutoMovieEnginePrepared<IPrepared> | IAutoMovieEngineRefusal<RefusalKind> {
    return pendingKernel("AutoMovieEngineMotionKeyChannels.prepare", [props]);
  }
}
