import type {
  IAutoMovieFrameReference,
  IAutoMovieInstantReference,
  IAutoMovieStagingStatement,
  IAutoMovieStagingValue,
} from "@automovie/interface";

import type { IPlaygroundComposition } from "./IPlaygroundComposition";

/**
 * A composition whose motion is one staging: who and what is placed, and what they do.
 *
 * It is plain data, so the editor changes it and an address can carry it. An act names a public
 * builder of `@automovie/motions` and its props. Whatever no builder says stands among the
 * statements in the words of the staging itself.
 *
 * The staging begins at its moment `opens`. The ground is the body `ground`, whose site `top` is
 * the floor at the height 0. A composition that places an object of that name brings its own.
 */
export interface IPlaygroundStaging {
  /** The bodies that act. */
  readonly performers: readonly IPlaygroundStaging.IPerformer[];

  /** The archetypes placed among them. */
  readonly objects: readonly IPlaygroundStaging.IObject[];

  /** What the bodies do, in the order in which an act without `from` follows another. */
  readonly acts: readonly IPlaygroundStaging.IAct[];

  /** What is stated beside the acts, such as moments, wind, water and what bears a body. */
  readonly statements?: readonly IAutoMovieStagingStatement[];

  /**
   * Its length, seconds, which its moment `closes` ends. Absent, it ends with the last moment
   * that a statement names, and there is no `closes`.
   *
   * @exclusiveMinimum 0
   */
  readonly seconds?: number;
}
export namespace IPlaygroundStaging {
  /** The state at the begin. */
  interface IPosed {
    /**
     * The frame in which its place is counted, such as the site of a table that bears it. It is
     * read at the begin, so a thing follows its table to another place or size. The world when absent.
     */
    readonly on?: IAutoMovieFrameReference;

    /** Coordinates that differ from rest. */
    readonly values?: readonly IAutoMovieStagingValue[];
  }

  /** One body that acts, over the point of the floor where it stands at rest. */
  export interface IPerformer extends IPosed, Readonly<
    Pick<IPlaygroundComposition.IPerformer, "subject" | "body" | "x" | "y" | "z" | "yaw">
  > {}

  /** One placed archetype. */
  export interface IObject extends IPosed, Readonly<
    Pick<
      IPlaygroundComposition.IObject,
      "subject" | "producer" | "kind" | "seed" | "params" | "x" | "y" | "z" | "yaw" | "rotation" | "fixed"
    >
  > {
    /**
     * The performer to whose measures a piece of armour is built, over the pieces listed before
     * it. What holds it there is a statement like any other.
     */
    readonly worn?: IPlaygroundComposition.IWornFitted;
  }

  /** One use of a public builder. */
  export interface IAct {
    /** Its id in the staging, without a slash. Its moments stand below it, such as `takes/end`. */
    readonly id: string;

    /** The builder, as an author calls it, such as `AutoMovieMotionReach.look`. */
    readonly name: string;

    /** The bodies that act in it, for the lanes of the timeline. */
    readonly bodies: readonly [string, ...string[]];

    /**
     * When it begins. Absent, when the last act before it ends that shares a body with it, and
     * with the staging where there is none.
     */
    readonly from?: IAutoMovieInstantReference;

    /** What calls it off. Absent, nothing. */
    readonly until?: IAutoMovieInstantReference;

    /** What the builder takes beside its id, its place in the source, `from` and `until`. */
    readonly props: Readonly<Record<string, unknown>>;
  }
}
