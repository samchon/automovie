import type { IAutoMovieCheckLegality } from "./IAutoMovieCheckLegality";
import type { IAutoMovieComposition } from "./IAutoMovieComposition";
import type { IAutoMovieMotionHumanActionLaw } from "./IAutoMovieMotionHumanActionLaw";
import type { IAutoMovieMotionHumanBlast } from "./IAutoMovieMotionHumanBlast";
import type { IAutoMovieMotionHumanForce } from "./IAutoMovieMotionHumanForce";
import type { IAutoMovieMotionHumanLayer } from "./IAutoMovieMotionHumanLayer";
import type { IAutoMovieMotionHumanObstacle } from "./IAutoMovieMotionHumanObstacle";
import type { IAutoMovieMotionHumanPerformer } from "./IAutoMovieMotionHumanPerformer";
import type { IAutoMovieMotionHumanProp } from "./IAutoMovieMotionHumanProp";
import type { IAutoMovieMotionHumanSharedCarry } from "./IAutoMovieMotionHumanSharedCarry";
import type { IAutoMovieScheduleCue } from "./IAutoMovieScheduleCue";

/**
 * The construction input of a performance of people and props,
 * `AutoMovieMotionHumanPerformance` in `@automovie/motions`, which places their
 * chained actions on the film clock and samples each person's displayed pose as
 * a pure function of film seconds.
 */
export namespace IAutoMovieMotionHumanPerformance {
  /**
   * Construction input for one deterministic performance: seed, performers,
   * props, composition and optional environmental constraints.
   */
  export interface IInput {
    /** The chain seed every draw starts from. */
    seed: string;

    /** The people. */
    performers: IAutoMovieMotionHumanPerformer[];

    /** The props actions aim at. */
    props?: IAutoMovieMotionHumanProp[];

    /**
     * Prepared rigid prop paths from first grip through final release. Each
     * episode names two different performers, their hands, handles and played
     * anchors. The performance checks their realized contacts and rejects
     * conflicting custody. After release the prop stays at its settled frame
     * until a later ordinary grip, mount or launch takes it.
     */
    sharedCarry?: readonly IAutoMovieMotionHumanSharedCarry.IPreparedEpisode[];

    /** What everyone does. */
    composition: IAutoMovieComposition;

    /**
     * Authored airborne turns use deterministic staged rotation by default,
     * preserving the law's centre path and fitted articulation without claiming
     * angular-momentum conservation. The existing landing pose requires
     * complete revolutions on each axis; nonclosing fractional turns need a
     * compatible landing outcome and are refused. Physical solves turns from
     * the composed body's inertia and take-off limit but does not repair that
     * legacy landing limitation. A flight with explicitly supplied momentum
     * always remains physical.
     */
    flight?: "staged" | "physical";

    /**
     * The production's legality rules, such as `KickboxingRules.rules`, checked
     * against the placed schedule with the engine's `checkLegality`; any
     * violation refuses the performance with every broken rule in the message.
     * None when absent.
     */
    rules?: readonly IAutoMovieCheckLegality.IRule[];

    /**
     * Laws of the production's own, performed like the vocabulary's under the
     * names they carry: an act the vocabulary lacks, written on the same kernel
     * (a clock, a base and part primitives), or a row of an existing law with
     * some of its parameters fixed. A name the vocabulary already has, or one
     * given twice, refuses the performance. A registered law draws from streams
     * keyed by its own name, so registering it changes no other action's draws.
     * `AutoMovieMotionHumanChain.extend` gives its typed method.
     */
    laws?: readonly IAutoMovieMotionHumanActionLaw<never>[];

    /**
     * Additive layers per subject, applied in order over the person's actions:
     * each for the whole film, or scheduled in a window between two instants
     * (`IAutoMovieMotionHumanLayer.IScheduled`).
     */
    layers?: Readonly<
      Record<string, readonly IAutoMovieMotionHumanLayer.Input[]>
    >;

    /**
     * Tracks of named instants that belong to no action, by track name: a
     * dialogue's line starts and accents, a score's beats
     * (`AutoMovieMotionHumanCue` builds both). An action is synced to one
     * (`AutoMovieMotionHumanChain.sync`) and cut on one (`until`) as on another
     * action's events; a track's name is used like an anchor, so no action may
     * be anchored under it.
     */
    cues?: Readonly<Record<string, readonly IAutoMovieScheduleCue[]>>;

    /**
     * Forces on the performers: impulses at an instant and forces sustained
     * over a span, read by the reactions the composition places
     * (`IAutoMovieMotionHumanActionContext.forces`). A force starts no action.
     * None when absent.
     */
    forces?: readonly IAutoMovieMotionHumanForce.Input[];

    /**
     * What stands in the performers' way: the scene's walls and solid objects
     * with their openings (`HumanObstacle`). A law that moves a body across the
     * floor reads them through its context and refuses a path through a solid;
     * none when absent, and then every path is free.
     */
    obstacles?: readonly IAutoMovieMotionHumanObstacle[];

    /**
     * Blasts in the scene: each gives a hit to every person within its radius
     * at its instant (`HumanBlast`, `hits`). None when absent.
     */
    blasts?: readonly IAutoMovieMotionHumanBlast.IBlast[];
  }
}
