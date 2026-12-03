import type { IAutoMovieMotionHumanPrepared } from "./IAutoMovieMotionHumanPrepared";
import type { IAutoMovieMotionHumanPreparedPart } from "./IAutoMovieMotionHumanPreparedPart";
import type { AutoMovieHumanoidBone } from "../skeleton/AutoMovieHumanoidBone";
import type { IAutoMovieMotionHumanAuthoringDrive } from "./IAutoMovieMotionHumanAuthoringDrive";
import type { IAutoMovieMotionHumanAuthoringHold } from "./IAutoMovieMotionHumanAuthoringHold";
import type { IAutoMovieMotionHumanAuthoringLaunch } from "./IAutoMovieMotionHumanAuthoringLaunch";
import type { IAutoMovieMotionHumanAuthoringMount } from "./IAutoMovieMotionHumanAuthoringMount";
import type { IAutoMovieMotionHumanAuthoringTool } from "./IAutoMovieMotionHumanAuthoringTool";
import type { IAutoMovieMotionHumanAuthoringWear } from "./IAutoMovieMotionHumanAuthoringWear";
import type { IAutoMovieMotionHumanLimits } from "./IAutoMovieMotionHumanLimits";
import type { IAutoMovieMotionHumanPhases } from "./IAutoMovieMotionHumanPhases";
import type { IAutoMovieMotionHumanPrimitive } from "./IAutoMovieMotionHumanPrimitive";
import type { IAutoMovieMotionHumanStrikingRecord } from "./IAutoMovieMotionHumanStrikingRecord";
import type { IAutoMovieMotionWeaponContact } from "./IAutoMovieMotionWeaponContact";
import type { IAutoMovieMotionWeaponPath } from "./IAutoMovieMotionWeaponPath";

/**
 * Contracts for composing prepared human motion.
 */
export namespace IAutoMovieMotionHumanAuthoring {
  /**
   * Joint ranges narrowed over a window of the action, in degrees on each joint's
   * flexion, abduction and twist. Two windows that narrow one joint at once intersect.
   */
  export interface ILimit {
    /** The narrowed joints and their ranges. */
    joints: Readonly<
      Partial<Record<AutoMovieHumanoidBone, IAutoMovieMotionHumanLimits.IJoint>>
    >;

    /** Seconds since the action's start the narrowing begins. */
    start: number;

    /** Seconds since the action's start it ends; at or after `from`. */
    end: number;
  }

  /**
   * One cue to an entity: what is cued and when. The entity's law reads it from its
   * cue track and admits it or refuses an unaided change.
   */
  export interface ICue {
    /** The cued entity. */
    entity: string;

    /** The cue's name in the entity's vocabulary (`legAid`, `whip`, `halt`). */
    name: string;

    /** Seconds since the action's start at which the cue is given. */
    time: number;
  }

  /**
   * A striking surface a part offers: the capsules it sweeps on the act's free
   * trajectory, and what it does once the performance commits its stop.
   *
   * The free trajectory is the act's posture without the modifiers that ride the
   * weapon after its stop, so the capsules show the strike as thrown. After the
   * performance commits the stops, the act passes each weapon its own contacts and
   * prepares every modifier again, so a ride re-plans on the committed stop; a
   * modifier's `prepare` is therefore idempotent.
   *
   * @todo Delete once every command returns
   *   `IAutoMovieMotionHumanPreparedPart`: it holds functions that run while
   *   the motion plays.
   */
  export interface IWeapon {
    /** The names of the act's modifiers that ride the weapon after its stop. */
    rides: readonly string[];

    /**
     * The capsules the weapon sweeps.
     *
     * @param trajectory The act's posture without the `rides` modifiers, at any second
     *   since the action's start.
     * @returns The capsules, each with an id unique in the act.
     */
    capsules(
      trajectory: IAutoMovieMotionHumanPrimitive.Reader,
    ): readonly IAutoMovieMotionWeaponPath[];

    /**
     * Receives the weapon's committed contacts, in time order.
     *
     * @param events The contacts whose weapon is one of its capsules.
     */
    stop(events: readonly IAutoMovieMotionWeaponContact[]): void;

    /**
     * The strike's record, when the weapon is a strike; the plan reports it. One weapon
     * of an act at most carries one.
     *
     * @returns The record.
     */
    record?(): IAutoMovieMotionHumanStrikingRecord.IRecord;
  }

  /** What a prepared motion is composed of. */
  export interface IPrepare
    extends Partial<
      Pick<
        IAutoMovieMotionHumanPrepared,
        | "interrupts"
        | "accepts"
        | "family"
        | "overlay"
        | "physical"
        | "physicalWindow"
        | "balance"
        | "balanceWindow"
      >
    > {
    /** The motion's phases. */
    phases: IAutoMovieMotionHumanPhases<string>;

    /** What carries the body, as long as the phases. */
    base: IAutoMovieMotionHumanPreparedPart;

    /** The parts over the base, later ones over earlier ones. */
    parts: readonly IAutoMovieMotionHumanPreparedPart[];

    /** The decisive instant, one of the events; none when absent. */
    decisive?: string;

    /** Channels an overlay may take; the descriptor's when absent. */
    yields?: IAutoMovieMotionHumanPrepared["yields"];
  }

  /**
   * A prop a part attaches to the performer or drives, each kind the plan record of
   * the same name with its tag: a hand's hold (`holds`), a worn prop (`wears`), a prop
   * mounted on another (`mounts`), a driven articulation (`drives`), the wielded tool
   * (`wields`), one per act, and a prop set flying (`launches`).
   */
  export type IAttachment =
    | IAutoMovieMotionHumanAuthoringHold
    | IAutoMovieMotionHumanAuthoringWear
    | IAutoMovieMotionHumanAuthoringMount
    | IAutoMovieMotionHumanAuthoringDrive
    | IAutoMovieMotionHumanAuthoringTool
    | IAutoMovieMotionHumanAuthoringLaunch;
}
