import type { IAutoMovieRandom } from "../../../../core/IAutoMovieRandom";
import type { IAutoMovieMotionError } from "../../../../errors/IAutoMovieMotionError";
import type { IAutoMovieResult } from "../../../../errors/IAutoMovieResult";
import type { IAutoMovieMotionTarget } from "../../../target/IAutoMovieMotionTarget";
import type { AutoMovieMotionHumanActionKey } from "../../action/AutoMovieMotionHumanActionKey";
import type { IAutoMovieMotionHumanBody } from "../../body/IAutoMovieMotionHumanBody";
import type { IAutoMovieMotionHumanContactWindow } from "../../contact/IAutoMovieMotionHumanContactWindow";
import type { IAutoMovieMotionHumanAttribute } from "../../law/IAutoMovieMotionHumanAttribute";
import type { IAutoMovieMotionHumanPerformanceAim } from "../../performance/IAutoMovieMotionHumanPerformanceAim";
import type { IAutoMovieMotionHumanSkill } from "../../performance/IAutoMovieMotionHumanSkill";
import type { AutoMovieMotionHumanScheduledInstant } from "./AutoMovieMotionHumanScheduledInstant";
import type { IAutoMovieMotionHumanLayerAffect } from "./IAutoMovieMotionHumanLayerAffect";
import type { IAutoMovieMotionHumanLayerBreath } from "./IAutoMovieMotionHumanLayerBreath";
import type { IAutoMovieMotionHumanLayerEyes } from "./IAutoMovieMotionHumanLayerEyes";
import type { IAutoMovieMotionHumanLayerIdle } from "./IAutoMovieMotionHumanLayerIdle";
import type { IAutoMovieMotionHumanLayerPosturalMood } from "./IAutoMovieMotionHumanLayerPosturalMood";
import type { IAutoMovieMotionHumanLayerScheduled } from "./IAutoMovieMotionHumanLayerScheduled";
import type { IAutoMovieMotionHumanLayerSpeechCadence } from "./IAutoMovieMotionHumanLayerSpeechCadence";
import type { IAutoMovieMotionHumanLayerWholeFilm } from "./IAutoMovieMotionHumanLayerWholeFilm";

/**
 * A movement added over whatever a person does, such as breathing or a laugh.
 *
 * A layer starts, cuts and ends no action. Planted feet and gripping hands
 * stay where they are. The compiler draws its variation from the performer's
 * seed. Give it in `IAutoMovieMotionHumanPerformance.IInput.layers`.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export type IAutoMovieMotionHumanLayer =
  | IAutoMovieMotionHumanLayerAffect
  | IAutoMovieMotionHumanLayerBreath
  | IAutoMovieMotionHumanLayerEyes
  | IAutoMovieMotionHumanLayerIdle
  | IAutoMovieMotionHumanLayerPosturalMood
  | IAutoMovieMotionHumanLayerSpeechCadence;

/** How a layer is scheduled and what the compiler reads for it. */
export namespace IAutoMovieMotionHumanLayer {
  /**
   * A performer's layer: for the whole film, given alone or as `wholeFilm`, or
   * inside a window.
   */
  export type IInput =
    | IAutoMovieMotionHumanLayer
    | IAutoMovieMotionHumanLayerWholeFilm
    | IAutoMovieMotionHumanLayerScheduled;

  /** What the compiler reads of a person for their layers. */
  export interface IContext {
    /** The person's subject id. */
    subject: string;

    /** The person's body. */
    body: IAutoMovieMotionHumanBody;

    /** The person's skill. */
    skill: IAutoMovieMotionHumanSkill;

    /**
     * The person's group attributes
     * (`IAutoMovieMotionHumanPerformer.attributes`), each in [0, 1]; absent
     * reads as neutral.
     */
    attributes?: Readonly<
      Partial<Record<IAutoMovieMotionHumanAttribute.Name, number>>
    >;

    /**
     * A target's world point and outward normal at a film second.
     *
     * @param target The target.
     * @returns The reader of the aim at film seconds `t`.
     */
    prepareAim(
      target: IAutoMovieMotionTarget,
    ): (
      t: number,
    ) => IAutoMovieResult<IAutoMovieMotionHumanPerformanceAim.IResult, IAutoMovieMotionError, null>;

    /**
     * The actions the person performs, in film order, so a layer can follow
     * them, as breath does after an effort.
     *
     * @returns The placed actions.
     */
    actions(): readonly IAutoMovieMotionHumanLayer.IAction[];

    /**
     * The layer's draw stream for one channel.
     *
     * @param channel The quantity drawn.
     * @returns The stream.
     */
    random(channel: string): IAutoMovieRandom;
  }

  /** The action a person performs at the second a layer is applied. */
  export interface IAction {
    /** Its name. */
    name: AutoMovieMotionHumanActionKey;

    /** The action it is a row of; its own name when it is none. */
    family: AutoMovieMotionHumanActionKey;

    /** Film second it became active. */
    start: number;

    /** Film second it stops. */
    end: number;

    /** Its events, in film seconds. */
    events: readonly IActionEvent[];

    /** Its contact windows, as shares of its own duration. */
    contacts: readonly IAutoMovieMotionHumanContactWindow[];
  }

  /** A layer's window in film seconds. */
  export interface IWindow {
    /** The second it starts. */
    start: number;

    /** The second it ends. */
    end: number;
  }

  /** One element of `events` of `IAction`. */
  export interface IActionEvent {
    /** Event name exposed to synchronisation queries. */
    name: string;
    /** Event instant in film seconds. */
    time: number;
  }

  /**
   * When a scheduled layer runs, how it fades and what its instants are named.
   */
  export interface IWindowTiming {
    /** When it starts; the film's start when absent. */
    start?: AutoMovieMotionHumanScheduledInstant;

    /** When it ends; the film's end when absent. */
    end?: AutoMovieMotionHumanScheduledInstant;

    /**
     * Seconds over which it comes in after `start` and goes out before `end`.
     * At 0 it is there from `start` to `end` without a transition, which only
     * the film's own start and end admit for a layer that holds the body away
     * from its pose. A blink is never faded: it is made whole inside the window.
     *
     * @minimum 0
     */
    fade: number;

    /**
     * A name under which the layer's own instants are addressed like an
     * action's events: `onset` (it starts coming in), `full` (it is fully in),
     * `offset` (it starts going out) and `end` (it is gone). A later layer's
     * window names them (`{ of: anchor, event: "full" }`), and
     * `AutoMovieMotionHumanPerformance.time` reads them. An action is synced
     * to them or cut on them only when the window does not itself wait for an
     * action: its `start` and `end` are then film seconds or instants of cue
     * tracks, known before any action is placed. The name is unique among
     * anchors, cue tracks and other layers.
     */
    anchor?: string;
  }
}
