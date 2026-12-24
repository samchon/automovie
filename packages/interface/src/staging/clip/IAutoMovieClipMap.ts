import type { IAutoMovieQuaternion } from "../../geometry/primitive/IAutoMovieQuaternion";
import type { IAutoMovieRigidTransform } from "../../geometry/primitive/IAutoMovieRigidTransform";
import type { IAutoMovieStagingValue } from "../IAutoMovieStagingValue";
import type { IAutoMovieFrameReference } from "../term/IAutoMovieFrameReference";
import type { IAutoMovieClipContact } from "./IAutoMovieClipContact";
import type { IAutoMovieClipPoint } from "./IAutoMovieClipPoint";

/**
 * How a recorded body stands for a rig.
 *
 * Nothing is matched by its name. What no entry names is left out and reported.
 */
export interface IAutoMovieClipMap {
  /** How the world of the recording lies in the staging. */
  readonly place: IAutoMovieClipMap.IPlace;

  /** Link of the recording that the root link follows. Absent, its root. */
  readonly carrier?: string;

  /** Links that take over the attitude or the direction of another one. */
  readonly pairs: readonly IAutoMovieClipMap.IPair[];

  /** Chains with other numbers of links that share one turn. */
  readonly chains: readonly IAutoMovieClipMap.IChain[];

  /** Slides that take over a place. */
  readonly slides: readonly IAutoMovieClipMap.ISlide[];

  /** Channels that take over a number of the recording. */
  readonly channels: readonly IAutoMovieClipMap.IChannel[];

  /** Ends that keep their place, and not their angles. */
  readonly ends: readonly IAutoMovieClipMap.IEnd[];

  /** Touches that become relations. */
  readonly contacts: readonly IAutoMovieClipContact[];

  /** One factor for all lengths, or `null` for the one that fits the chains. */
  readonly scale: number | null;

  /**
   * Seconds of the staging for one second of the recording, or `null` for the
   * number with which a fall of that size stays true.
   */
  readonly pace: number | null;
}
export namespace IAutoMovieClipMap {
  /** The frame, the axes and the pose in which both bodies are compared. */
  export interface IPlace {
    /** The frame in which the root is stated. */
    readonly in: IAutoMovieFrameReference;

    /** Turn from the axes of the recording to those of `in`. */
    readonly turn: IAutoMovieQuaternion;

    /** Place of the root link in `in` in the compared pose. */
    readonly root: IAutoMovieRigidTransform;

    /** The compared pose of the rig. Absent, the rest values. */
    readonly values?: readonly IAutoMovieStagingValue[];
  }

  /** One link for one link. */
  export interface IPair {
    /** Link of the recording. */
    readonly from: string;

    /** Link of the rig. */
    readonly to: string;

    /** Whether the whole attitude is taken over, or only where the link points. */
    readonly align: "attitude" | "direction";
  }

  /** Several links for several links. */
  export interface IChain {
    /** First and last link of the recording. */
    readonly from: readonly [first: string, last: string];

    /** First and last link of the rig. */
    readonly to: readonly [first: string, last: string];

    /** What is taken over, as for a pair. */
    readonly align: "attitude" | "direction";
  }

  /** A slide of the rig that follows a link of the recording. */
  export interface ISlide {
    /** Link of the recording. */
    readonly from: string;

    /** Joint of the rig. */
    readonly to: string;

    /** Factor on the length. */
    readonly scale: number;
  }

  /** A channel of the rig that follows one number of the recording. */
  export interface IChannel {
    /** Id of the node. */
    readonly node: string;

    /** Which track of it. */
    readonly path: "translation" | "rotation" | "scale" | "weights";

    /**
     * Which number of it, from 0.
     *
     * @multipleOf 1
     */
    readonly component: number;

    /** The channel. */
    readonly to: string;

    /** The value is the number times `factor` plus `offset`. */
    readonly factor: number;

    /** In the unit of the channel. */
    readonly offset: number;

    /**
     * Greatest error, in the unit of the channel.
     *
     * @exclusiveMinimum 0
     */
    readonly error: number;
  }

  /** An end of the rig that goes where that of the recording goes. */
  export interface IEnd {
    /** The end. */
    readonly end: string;

    /** Link of the recording at which the same chain begins. */
    readonly carrier: string;

    /** Where that chain ends. */
    readonly tip: IAutoMovieClipPoint;
  }
}
