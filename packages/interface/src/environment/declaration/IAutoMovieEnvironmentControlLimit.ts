import type { IAutoMovieCompilerLocation } from "../../compiler/IAutoMovieCompilerLocation";

/**
 * Concurrency limit bounding how many controls of a named set may lie inside
 * their active intervals at the same instant.
 *
 * Evaluated over a staged motion without moving any control; violations report
 * the active members, the interval and {@link maxActive}.
 */
export interface IAutoMovieEnvironmentControlLimit {
  /** Literal identifier unique among sibling limits. */
  readonly id: string;

  /**
   * Controls participating in this concurrency limit.
   *
   * @minItems 2
   */
  readonly members: readonly IAutoMovieEnvironmentControlLimit.IMember[];

  /**
   * Maximum number of members allowed inside their {@link IMember.active}
   * intervals at the same instant.
   *
   * @type uint32
   * @minimum 0
   */
  readonly maxActive: number;

  /** Authored source location carried for diagnostics. */
  readonly location?: IAutoMovieCompilerLocation;
}

export namespace IAutoMovieEnvironmentControlLimit {
  /** One control participating in a concurrency limit. */
  export interface IMember {
    /** Path of the placed occurrence owning the control. */
    readonly thing: readonly [string, ...string[]];

    /** Public control name on that occurrence. */
    readonly control: string;

    /**
     * Inclusive `[least, most]` coordinate interval in the control's unit
     * where this member counts as active.
     */
    readonly active: readonly [number, number];
  }
}
