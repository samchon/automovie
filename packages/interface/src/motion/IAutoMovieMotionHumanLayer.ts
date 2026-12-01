import type { IAutoMovieRandom } from "../core/IAutoMovieRandom";
import type { AutoMovieMotionHumanActionKey } from "./AutoMovieMotionHumanActionKey";
import type { AutoMovieMotionHumanChannel } from "./AutoMovieMotionHumanChannel";
import type { AutoMovieMotionHumanScheduledInstant } from "./AutoMovieMotionHumanScheduledInstant";
import type { IAutoMovieMotionHumanAttribute } from "./IAutoMovieMotionHumanAttribute";
import type { IAutoMovieMotionHumanBody } from "./IAutoMovieMotionHumanBody";
import type { IAutoMovieMotionHumanContactWindow } from "./IAutoMovieMotionHumanContactWindow";
import type { IAutoMovieMotionHumanLayerSavedScheduled } from "./IAutoMovieMotionHumanLayerSavedScheduled";
import type { IAutoMovieMotionHumanLayerSavedWholeFilm } from "./IAutoMovieMotionHumanLayerSavedWholeFilm";
import type { IAutoMovieMotionHumanLayerSource } from "./IAutoMovieMotionHumanLayerSource";
import type { IAutoMovieMotionHumanLayerWindowSource } from "./IAutoMovieMotionHumanLayerWindowSource";
import type { IAutoMovieMotionHumanPerformanceAim } from "./IAutoMovieMotionHumanPerformanceAim";
import type { IAutoMovieMotionHumanPreparedPart } from "./IAutoMovieMotionHumanPreparedPart";
import type { IAutoMovieMotionHumanSkill } from "./IAutoMovieMotionHumanSkill";
import type { IAutoMovieMotionTarget } from "./IAutoMovieMotionTarget";

/**
 * An additive layer over whatever action a person performs: gaze, breathing, an
 * affect display. A layer never starts, cuts or ends an action; it prepares its
 * own contribution once, as tracks on film seconds, and the performance adds
 * them over the actions, the way layered animation adds an additive pose on top
 * of a base locomotion.
 *
 * A layer must keep every planted or gripping limb goal unchanged, because
 * contacts are re-solved from those goals and must not slide; it should change
 * joints a body action leaves free (the eyes, the head, the chest's breathing)
 * or add small offsets to the root and the trunk. Its draws come from `random`,
 * keyed by the performer and the layer's name.
 *
 * A layer runs for the whole film, or inside a window the performance is given
 * with it ({@link IAutoMovieMotionHumanLayer.IScheduled}): from and to a film
 * second or an instant of an action or of a cue track, entered and left over a
 * fade so neither end steps.
 */
export interface IAutoMovieMotionHumanLayer {
  /** Stable layer name, unique per performer; keys the layer's draws. */
  name: string;

  /**
   * The channels whose joints the layer writes: the head and the trunk for
   * gaze, breath and an affect display, an arm for a mood that lets it hang. A
   * layer scheduled in a window during which one of the person's actions holds
   * a limb channel it names by a contact (a grip on that hand, a planted foot
   * of that leg) is refused when the performance is built; the head and the
   * trunk bear no contact window, so naming them refuses nothing. Absent for a
   * layer that does not say what it writes.
   */
  channels?: readonly AutoMovieMotionHumanChannel[];

  /**
   * The layer's contribution over its window, prepared once as data.
   *
   * @param context The person and the performance's queries.
   * @param window The film seconds it runs in.
   * @returns Its tracks on film seconds, added to the motion beneath.
   */
  prepare(
    context: IAutoMovieMotionHumanLayer.IContext,
    window: IAutoMovieMotionHumanLayer.IWindow,
  ): IAutoMovieMotionHumanPreparedPart;
}

/**
 * Contracts used by HumanAffect.layer, HumanBreath.layer, HumanGaze.layer,
 * HumanAirborneShape.layer.
 */
export namespace IAutoMovieMotionHumanLayer {
  /** What a layer can read. */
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
     * @param seconds Film seconds.
     * @returns The aim.
     */
    aim(
      target: IAutoMovieMotionTarget,
      seconds: number,
    ): IAutoMovieMotionHumanPerformanceAim.IResult;

    /**
     * The actions the person performs, in film order, so a layer can follow
     * them: gaze ahead of a turn, breath after an effort.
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
    from: number;

    /** Film second it stops. */
    to: number;

    /** Its events, in film seconds. */
    events: readonly IActionEvent[];

    /** Its contact windows, as shares of its own duration. */
    contacts: readonly IAutoMovieMotionHumanContactWindow[];
  }

  /** A layer's window in film seconds. */
  export interface IWindow {
    /** The second it starts. */
    from: number;

    /** The second it ends. */
    to: number;
  }

  /**
   * A layer with the window it runs in.
   *
   * The layer is given as it is, or as a function of the window's seconds for
   * one that times itself inside it: a sigh when a partner's exit ends is `{
   * from: { of: "exit", event: "end" }, layer: (w) => HumanAffect.layer([{
   * kind: "sigh", at: w.from }]) }`.
   */
  export type IScheduled =
    | IAutoMovieMotionHumanLayerWindowSource
    | IAutoMovieMotionHumanLayerSavedScheduled;

  /**
   * A performer's layer as authored: tagged, or an untagged record that
   * predates the tag.
   *
   * A bare layer is read as `wholeFilm`; an untagged scheduled record is read
   * as `factory` when its `layer` is a function and as `value` otherwise.
   */
  export type IInput =
    | IAutoMovieMotionHumanLayerSource
    | IAutoMovieMotionHumanLayerSavedWholeFilm
    | IAutoMovieMotionHumanLayerSavedScheduled;

  /**
   * Build a layer that times itself inside its placed window.
   *
   * @param window The window's start and end, film seconds.
   * @returns The layer to apply inside that window.
   */
  export type LayerFactory = (window: IWindow) => IAutoMovieMotionHumanLayer;

  /** One element of `events` of `IAction`. */
  export interface IActionEvent {
    /** Event name exposed to synchronisation queries. */
    name: string;
    /** Event instant in film seconds. */
    seconds: number;
  }

  /**
   * Excludes `from`, `to`, `fade`, `anchor` and `factory` from a whole-film
   * layer.
   */
  export interface IWholeFilmOptions {
    from?: never;
    to?: never;
    fade?: never;
    anchor?: never;
    factory?: never;
  }

  /**
   * When a scheduled layer runs, how it fades and what its instants are named.
   */
  export interface IWindowTiming {
    /** When it starts; the film's start when absent. */
    from?: AutoMovieMotionHumanScheduledInstant;

    /** When it ends; the film's end when absent. */
    to?: AutoMovieMotionHumanScheduledInstant;

    /**
     * Seconds over which it comes in after `from` and goes out before `to`; an
     * overlay's fade when absent.
     */
    fade?: number;

    /**
     * A name under which the layer's own instants are addressed like an
     * action's events: `onset` (it starts coming in), `full` (it is fully in),
     * `offset` (it starts going out) and `end` (it is gone). A later layer's
     * window names them (`{ of: anchor, event: "full" }`), and
     * `AutoMovieMotionHumanPerformance.instant` reads them. An action is synced
     * to them or cut on them only when the window does not itself wait for an
     * action: its `from` and `to` are then film seconds or instants of cue
     * tracks, known before any action is placed. The name is unique among
     * anchors, cue tracks and other layers.
     */
    anchor?: string;
  }
}
