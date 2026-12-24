import type { IPlaygroundComposition } from "../../playground/structures/IPlaygroundComposition";
import type { IScenePart } from "./IScenePart";

/**
 * One applied scene the site plays: who is in it, what is placed in it, what
 * they do, and the takes that replay it with other seeds, bodies or skill.
 *
 * A scene is data. The gallery lists a scene that plays, a page computes
 * each of its takes in the browser when the take's view comes into the
 * window, and the playground opens its composition. A composition naming a
 * template, mutual or archetype the packages do not export is a broken
 * record: the gallery's unit suite and the bake fail on it.
 */
export interface IScene {
  /** The route segment of its page, unique among scenes. */
  id: string;

  /** The title a card and the page show. */
  title: string;

  /** One sentence saying what happens. */
  summary: string;

  /** The setting the gallery groups it under. */
  setting: IScene.Setting;

  /** Who is in it: one entry per performer of the composition, in the same order. */
  cast: IScene.ICast[];

  /**
   * What it composes, with every person's starting place and body; null for
   * a planned scene, which the packages cannot compose yet.
   */
  composition: IPlaygroundComposition | null;

  /**
   * The stagings that it shows, each compiled alone. A scene has either parts or a `composition`.
   *
   * @minItems 1
   */
  parts?: readonly IScenePart[];

  /** The takes, the first one being the scene itself; empty for a planned scene. */
  takes: IScene.ITake[];

  /** Where the camera stands when the scene opens. */
  camera: IScene.ICamera;

  /** Placed emitters that switch on at named instants in the take. */
  practicalLights?: IScene.IPracticalLight[];

  /**
   * The issues it waits on while the installed packages cannot play it;
   * empty for a scene written against what master exports.
   */
  needs: number[];

  /** For a planned scene: the pieces it will compose and what it will show. */
  planned?: IScene.IPlanned;

  /** Its place in the landing page's hero, lowest first; not featured when absent. */
  featured?: number;

  /** Played by a page, but not listed in the gallery. */
  hidden?: boolean;
}
export namespace IScene {
  /** A prop's fixed light affordance and the timed action that switches it on. */
  export interface IPracticalLight {
    /** The placed prop's scene id. */
    prop: string;

    /** Its fixed light-emitter affordance. */
    emitter: string;

    /** The performer's action and event that switch it on in the played take. */
    on: IPracticalLightCue;

    /** The on-state point light's colour, a 24-bit sRGB number. */
    color: number;

    /** The on-state point light's intensity, candela. */
    intensity: number;
  }
  /** A named event of one performer's action in the played take. */
  export interface IPracticalLightCue {
    /** The performer. */
    subject: string;

    /** The action's id in the timeline, the first span of that id. */
    action: string;

    /** The action's event name. */
    event: string;
  }

  /** The settings the gallery groups scenes under, in its order, with what its chips call them. */
  export const SETTING_LABELS = {
    everyday: "Everyday",
    street: "Street",
    sport: "Sport",
    gym: "Gym",
    combat: "Combat",
    partner: "Partner",
    ride: "Riding and vehicles",
    work: "Work",
    troops: "Troops and crowds",
    entity: "Entity motion",
  } as const satisfies Readonly<Record<string, string>>;

  /** A setting the gallery groups scenes under. */
  export type Setting = keyof typeof SETTING_LABELS;

  /** The settings in the gallery's order. */
  export const SETTINGS: readonly Setting[] = Object.keys(SETTING_LABELS) as Setting[];

  /** One person of the cast. */
  export interface ICast {
    /** The performer's subject id in the composition. */
    subject: string;

    /** What the person is in the scene, such as "barista" or "fencer". */
    role: string;
  }

  /**
   * One take: the scene's composition with some of its choices changed. A
   * member left out keeps the scene's own choice.
   */
  export interface ITake {
    /** What the take changes, as its label says it: "Seed 2", "Novices". */
    label: string;

    /** The seed every draw starts from. */
    seed?: string;

    /** The body of each named performer, by its subject id, or by its player for a part that plays a case. */
    bodies?: Record<string, IPlaygroundComposition.Body>;

    /** The skill of each named performer, by subject id. */
    proficiency?: Record<string, IPlaygroundComposition.Proficiency>;

    /**
     * The scene as it is staged for this take's bodies, where its places and
     * dimensions follow their measures. The scene's own composition when absent.
     */
    staging?: IPlaygroundComposition;
  }

  /** The camera a scene opens with. */
  export interface ICamera {
    /** The named view. */
    view: "three-quarter" | "front" | "side" | "top";

    /** Metres from the middle of the action; framed to fit when absent. */
    distance?: number;
  }

  /** What a planned scene will compose. */
  export interface IPlanned {
    /** The cast and the objects, in words. */
    cast: string;

    /** The pieces the planned issues add, in words. */
    pieces: string;
  }
}
