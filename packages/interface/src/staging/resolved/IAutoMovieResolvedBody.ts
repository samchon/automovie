import type { IAutoMovieRigidTransform } from "../../geometry/primitive/IAutoMovieRigidTransform";
import type { IAutoMovieStagingVelocity } from "../IAutoMovieStagingVelocity";
import type { IAutoMovieStagedSamplePresent } from "../compiled/IAutoMovieStagedSamplePresent";
import type { IAutoMovieResolvedFrame } from "./IAutoMovieResolvedFrame";
import type { IAutoMovieResolvedLayer } from "./IAutoMovieResolvedLayer";
import type { IAutoMovieResolvedRig } from "./IAutoMovieResolvedRig";

/** One body of a staging with its admitted rig. */
export interface IAutoMovieResolvedBody {
  /** Id in the staging. */
  readonly id: string;

  /** Its rig. */
  readonly rig: IAutoMovieResolvedRig;

  /** Whether its root stays where it is unless a statement moves it. */
  readonly fixed: boolean;

  /** Resolved moment of a timed placement pickup, independent of the body's existence. */
  readonly pickup?: number;

  /**
   * Numbers of loose parts simulated throughout their lives. An unnamed sheet can begin
   * simulation at a fitting or when a statement requires forces. Absent, none is named.
   */
  readonly simulates?: readonly number[];

  /** Resolved supports in declaration order. Absent or empty when none apply. */
  readonly fittings?: readonly IAutoMovieResolvedBody.IFitting[];

  /** Whether its simulated parts come to rest before they begin. Absent, they do not. */
  readonly settles?: boolean;

  /** Matter that lies over its links. Absent, there is none. */
  readonly layers?: readonly IAutoMovieResolvedLayer[];

  /**
   * How it begins. `null` when a statement places it from its first moment on, and for
   * a body that never begins.
   */
  readonly start: IAutoMovieResolvedBody.IStart | null;

  /**
   * Number of the moment at which it begins to exist. A body that only a change in a group
   * of a choice begins has 1, the end of the staging, for both ends while nobody has taken
   * that group.
   */
  readonly from: number;

  /** Number of the moment at which it ceases to exist. */
  readonly to: number;
}
export namespace IAutoMovieResolvedBody {
  /** The same sheet remains in the simulation on both sides of each support boundary. */
  export interface IFitting {
    /** Index of the sheet in the rig's loose parts. */
    readonly part: number;

    /** Layer id in the declaration supplying this rig. */
    readonly layer: string;

    /** Index of the body whose pose places the layer in world metres. */
    readonly carrier: number;

    /** First staging moment, included. */
    readonly from: number;

    /** Last staging moment, excluded. */
    readonly to: number;

    /** Seconds from the first moment to full support. Omission means zero. */
    readonly closes?: number;
  }

  /** The state in which a body begins, for every coordinate of its rig. */
  export interface IStart {
    /** The frame that places the root link. */
    readonly in: IAutoMovieResolvedFrame;

    /** The root link in that frame. */
    readonly place: IAutoMovieRigidTransform;

    /** The value of each coordinate: the stated one, else its rest value. */
    readonly values: Float64Array;

    /** The rate of each coordinate per second, 0 where none is stated. */
    readonly rates: Float64Array;

    /**
     * Velocity of the root link in world axes, as far as it is stated. A member that is
     * absent, and `null` for both, is that of the frame `in`.
     */
    readonly velocity: IAutoMovieStagingVelocity | null;

    /** Tie memory from an earlier motion. Absent, ties engage from this start. */
    readonly ties?: IAutoMovieStagedSamplePresent["ties"];

    /**
     * Its loose parts, the links that came off and the loops of joints that let go, as an
     * earlier motion leaves them, in the world. `frames` and `velocities` place the links
     * that came off. Absent, the loose parts begin at the rest shape of the rig on their
     * body, and every joint holds.
     */
    readonly loose?: Pick<
      IAutoMovieStagedSamplePresent,
      "loose" | "looseSpeeds" | "cells" | "rest" | "memory" | "parted" | "opened"
    > &
      Partial<Pick<IAutoMovieStagedSamplePresent, "frames" | "velocities">>;
  }
}
