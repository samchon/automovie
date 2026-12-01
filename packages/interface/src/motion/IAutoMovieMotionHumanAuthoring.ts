import type { IAutoMovieMotionHumanPrepared } from "./IAutoMovieMotionHumanPrepared";
import type { IAutoMovieMotionHumanPreparedPart } from "./IAutoMovieMotionHumanPreparedPart";
import type { AutoMovieHumanSide } from "../human/AutoMovieHumanSide";
import type { AutoMovieHumanoidBone } from "../skeleton/AutoMovieHumanoidBone";
import type { IAutoMovieMotionEvent } from "./IAutoMovieMotionEvent";
import type { IAutoMovieMotionHumanActionContext } from "./IAutoMovieMotionHumanActionContext";
import type { IAutoMovieMotionHumanActionLaw } from "./IAutoMovieMotionHumanActionLaw";
import type { IAutoMovieMotionHumanActionPlan } from "./IAutoMovieMotionHumanActionPlan";
import type { IAutoMovieMotionHumanAuthoringDrive } from "./IAutoMovieMotionHumanAuthoringDrive";
import type { IAutoMovieMotionHumanAuthoringHold } from "./IAutoMovieMotionHumanAuthoringHold";
import type { IAutoMovieMotionHumanAuthoringLaunch } from "./IAutoMovieMotionHumanAuthoringLaunch";
import type { IAutoMovieMotionHumanAuthoringMount } from "./IAutoMovieMotionHumanAuthoringMount";
import type { IAutoMovieMotionHumanAuthoringTool } from "./IAutoMovieMotionHumanAuthoringTool";
import type { IAutoMovieMotionHumanAuthoringWear } from "./IAutoMovieMotionHumanAuthoringWear";
import type { IAutoMovieMotionHumanBase } from "./IAutoMovieMotionHumanBase";
import type { IAutoMovieMotionHumanContactWindow } from "./IAutoMovieMotionHumanContactWindow";
import type { IAutoMovieMotionHumanDefault } from "./IAutoMovieMotionHumanDefault";
import type { IAutoMovieMotionHumanEffectorGoal } from "./IAutoMovieMotionHumanEffectorGoal";
import type { IAutoMovieMotionHumanFlight } from "./IAutoMovieMotionHumanFlight";
import type { IAutoMovieMotionHumanForceSustainedInput } from "./IAutoMovieMotionHumanForceSustainedInput";
import type { IAutoMovieMotionHumanLimits } from "./IAutoMovieMotionHumanLimits";
import type { IAutoMovieMotionHumanModifier } from "./IAutoMovieMotionHumanModifier";
import type { IAutoMovieMotionHumanPhases } from "./IAutoMovieMotionHumanPhases";
import type { IAutoMovieMotionHumanPrimitive } from "./IAutoMovieMotionHumanPrimitive";
import type { IAutoMovieMotionHumanStrikingRecord } from "./IAutoMovieMotionHumanStrikingRecord";
import type { IAutoMovieMotionHumanVariation } from "./IAutoMovieMotionHumanVariation";
import type { IAutoMovieMotionSlot } from "./IAutoMovieMotionSlot";
import type { IAutoMovieMotionWeaponContact } from "./IAutoMovieMotionWeaponContact";
import type { IAutoMovieMotionWeaponPath } from "./IAutoMovieMotionWeaponPath";

/**
 * Contracts of an authored human action law and the parts it composes
 * (`AutoMovieMotionHumanAuthoring`).
 *
 * A law written on them contains no motion math: its plan asks the authoring
 * owners (`AutoMovieMotionHumanPhases`, `AutoMovieMotionHumanReach`,
 * `AutoMovieMotionHumanGrip` and the rest) for parts, and returns them with its
 * phases and base as one act, which `AutoMovieMotionHumanAuthoring.act`
 * composes into the plan the performance reads.
 */
export namespace IAutoMovieMotionHumanAuthoring {
  /**
   * What one authoring command contributes to an action: the channel writers it
   * claims, the weighted modifiers it stacks, the events it names, the slots it
   * occupies, the defaults it consumed, the goals the trunk keeps in reach for
   * it and the attachments it records.
   *
   * Every command of the authoring owners returns one part. A law passes the
   * parts its commands returned to `AutoMovieMotionHumanAuthoring.act` and
   * never builds one by hand.
   *
   * @todo Delete once every command returns
   *   `IAutoMovieMotionHumanPreparedPart`: it holds functions that run while
   *   the motion plays.
   */
  export interface IPart {
    /**
     * Exclusive channel writers; the composition refuses two claiming one
     * channel over overlapping windows.
     */
    primitives: readonly IAutoMovieMotionHumanPrimitive[];

    /** Weighted writers, run after every primitive by stage and then list order. */
    modifiers: readonly IAutoMovieMotionHumanModifier[];

    /**
     * Events the part names (a contact, a release, a closure), as shares of the
     * duration.
     */
    events: readonly IAutoMovieMotionEvent[];

    /**
     * The slots the part occupies and when, in seconds since the action's
     * start; the performance refuses a slot held twice at once.
     */
    claims: readonly IAutoMovieMotionSlot.IClaim[];

    /** The defaults the part read, each with the value used. */
    defaults: readonly IAutoMovieMotionHumanDefault.IUse[];

    /**
     * Goals the trunk keeps within reach for the part, each over its window:
     * the act solves one lean over every part's goals, the least that keeps
     * each within reach at every second of its window
     * (`AutoMovieMotionHumanTrunk.lean`). None for a part that needs no lean.
     */
    leans: readonly ILean[];

    /**
     * The props the part holds, wears, mounts, drives or wields, as the plan
     * records them.
     */
    attachments: readonly IAttachment[];

    /**
     * The striking surfaces the part offers to the performance's joint contact
     * resolution; none when absent.
     */
    weapons?: readonly IWeapon[];

    /**
     * The skill ranges the part read, each with the value used
     * (`AutoMovieMotionHumanVariation`); none when absent.
     */
    variations?: readonly IAutoMovieMotionHumanVariation.IUse[];

    /**
     * The cues the part gives other entities (a rider's leg aid to the horse, a
     * whip stroke, a call to a dog), which the performance publishes on each
     * entity's cue track before that entity's law plans; none when absent.
     */
    cues?: readonly ICue[];

    /**
     * The ballistic flight the part plans (`AutoMovieMotionHumanFlight.arc`),
     * which the act reports as the plan's `flight`; one part of an act at most
     * carries one. None when absent.
     */
    flight?: IAutoMovieMotionHumanFlight;

    /**
     * Joint ranges the part narrows over windows of the action
     * (`AutoMovieMotionHumanLimits.narrow`), which every fit of the posture
     * resolver and the arm planner honours while it fits; none when absent.
     */
    limits?: readonly ILimit[];

    /**
     * The base the act ends on (`{ kind: "lying" }` after a body is set down
     * lying), which the plan reports as its `base` so the next action enters
     * from it; parts that name one name the same. The plan's base is as the
     * composition leaves it when absent.
     */
    ends?: IAutoMovieMotionHumanBase;

    /**
     * Contact windows the part holds without claiming a channel (a foot planted
     * by a contact-stage modifier, a grip a modifier re-asserts), as shares of
     * the plan's duration like the plan's own; the act appends them to the
     * plan's contacts after the primitives'. None when absent.
     */
    contacts?: readonly IAutoMovieMotionHumanContactWindow[];

    /**
     * Sustained forces the part puts on other performers (a grip's pull that
     * draws a partner off balance, `AutoMovieMotionHumanForce.pull`), one per
     * grip site, each naming its subject. `from`, `to` and a rule's argument
     * are seconds since the action's start, within the action. The performance
     * moves them to film seconds and adds them to the subject's forces
     * (`IAutoMovieMotionHumanActionContext.forces`) beside the scene's. None
     * when absent.
     */
    forces?: readonly IAutoMovieMotionHumanForceSustainedInput[];
  }

  /**
   * Joint ranges narrowed over a window of the action, in degrees on each
   * joint's flexion, abduction and twist. Two windows that narrow one joint at
   * once intersect.
   */
  export interface ILimit {
    /** The narrowed joints and their ranges. */
    joints: Readonly<
      Partial<Record<AutoMovieHumanoidBone, IAutoMovieMotionHumanLimits.IJoint>>
    >;

    /** Seconds since the action's start the narrowing begins. */
    from: number;

    /** Seconds since the action's start it ends; at or after `from`. */
    to: number;
  }

  /**
   * One cue to an entity: what is cued and when. The entity's law reads it from
   * its cue track and admits it or refuses an unaided change.
   */
  export interface ICue {
    /** The cued entity. */
    entity: string;

    /** The cue's name in the entity's vocabulary (`legAid`, `whip`, `halt`). */
    name: string;

    /** Seconds since the action's start at which the cue is given. */
    seconds: number;
  }

  /**
   * A striking surface a part offers: the capsules it sweeps on the act's free
   * trajectory, and what it does once the performance commits its stop.
   *
   * The free trajectory is the act's posture without the modifiers that ride the
   * weapon after its stop, so the capsules show the strike as thrown. After the
   * performance commits the stops, the act passes each weapon its own contacts
   * and prepares every modifier again, so a ride re-plans on the committed
   * stop; a modifier's `prepare` is therefore idempotent.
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
     * @param trajectory The act's posture without the `rides` modifiers, at any
     *   second since the action's start.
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
     * The strike's record, when the weapon is a strike; the plan reports it
     * (`IAutoMovieMotionHumanActionPlan.record`). One weapon of an act at most
     * carries one.
     *
     * @returns The record.
     */
    record?(): IAutoMovieMotionHumanStrikingRecord.IRecord;
  }

  /**
   * A goal the trunk keeps within reach over a window of the action: the lean
   * leaves 0 at `from`, holds the least lean that reaches the goal from `at` to
   * `until`, and is back at 0 at `to`, minimum-jerk on both ramps. Every second
   * is since the action's start, in the order `from <= at <= read <= until <=
   * to`.
   *
   * @todo Delete once every command returns
   *   `IAutoMovieMotionHumanPreparedPart`: it holds functions that run while
   *   the motion plays.
   */
  export interface ILean {
    /** The goal. */
    goal: IAutoMovieMotionHumanEffectorGoal;

    /** The holding hand for a prop goal, especially when both hands hold it. */
    side?: AutoMovieHumanSide;

    /** The second the lean leaves 0, as the reach toward the goal opens. */
    from: number;

    /** The second the goal must be within reach. */
    at: number;

    /** The last second the goal is held within reach; `to` when absent. */
    until?: number;

    /**
     * The last second whose goal the lean reads. From it to `until` the lean
     * keeps the one it needed there, unchanged, as a hold whose base and goal
     * are fixed keeps its pose: a handle gripped at `at` and held past the
     * action is read at `at` alone. `until` when absent.
     */
    read?: number;

    /** The second the lean is back at 0. */
    to: number;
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
        | "balance"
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
   * What an authored action is made of.
   *
   * @todo Delete once every command returns
   *   `IAutoMovieMotionHumanPreparedPart`: it holds functions that run while
   *   the motion plays.
   */
  export interface IAct {
    /** The action's phases; their clock is the plan's clock. */
    phases: IAutoMovieMotionHumanPhases<string>;

    /** The posture every unclaimed channel keeps, as long as the phases. */
    base: IAutoMovieMotionHumanActionPlan;

    /** The parts, in any order; modifiers keep their list order within a stage. */
    parts: readonly IPart[];

    /**
     * The decisive instant, when the action has one: one of the phases'
     * instants, which the plan reports as its contact.
     */
    decisive?: string;

    /**
     * The physical window the act declares, in action seconds
     * (`IAutoMovieMotionHumanActionPlan.physicalWindow`): where the engine
     * simulates the body instead of the act's posture. None when absent.
     */
    physical?: IAutoMovieMotionHumanActionPlan.IPhysicalWindow;

    /**
     * What this occurrence lets an overlay take, where its parameters decide it
     * apart from the law (`IAutoMovieMotionHumanActionLaw.yields`): a stair
     * climb gripping the rail with one hand keeps that arm from overlays. The
     * plan reports it as its `yields`; the law's when absent.
     */
    yields?: IAutoMovieMotionHumanActionPlan["yields"];
  }

  /**
   * An authored law: an action law whose plan returns an act.
   *
   * Everything else carries over from the action law (its name, family,
   * declared cuts, yields, overlay and carrier flags, balance and readers), so
   * an authored law declares what a written one does.
   *
   * @template P The law's parameters.
   *
   * @todo Delete once every command returns
   *   `IAutoMovieMotionHumanPreparedPart`: it holds functions that run while
   *   the motion plays.
   */
  export interface ILaw<P extends object> extends Omit<
    IAutoMovieMotionHumanActionLaw<P>,
    "plan"
  > {
    /**
     * The discipline the law belongs to, whose cited skill differences its
     * commands read through the context
     * (`IAutoMovieMotionHumanActionContext.discipline`); the generic ranges
     * when absent.
     */
    discipline?: IAutoMovieMotionHumanVariation.IDiscipline;

    /**
     * Plans one occurrence: the commands' parts and the phases.
     *
     * @param context The occurrence's context.
     * @returns The act `AutoMovieMotionHumanAuthoring.act` composes.
     */
    plan(context: IAutoMovieMotionHumanActionContext<P>): IAct;
  }

  /**
   * A prop a part attaches to the performer or drives, each kind the plan
   * record of the same name with its tag: a hand's hold (`holds`), a worn prop
   * (`wears`), a prop mounted on another (`mounts`), a driven articulation
   * (`drives`), the wielded tool (`wields`), one per act, and a prop set flying
   * (`launches`).
   */
  export type IAttachment =
    | IAutoMovieMotionHumanAuthoringHold
    | IAutoMovieMotionHumanAuthoringWear
    | IAutoMovieMotionHumanAuthoringMount
    | IAutoMovieMotionHumanAuthoringDrive
    | IAutoMovieMotionHumanAuthoringTool
    | IAutoMovieMotionHumanAuthoringLaunch;
}
