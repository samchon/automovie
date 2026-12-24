import type {
  IAutoMovieCompilerLocation,
  IAutoMovieDirections,
  IAutoMovieFrameBody,
  IAutoMovieFrameHeld,
  IAutoMovieFrameOffset,
  IAutoMovieFrameReference,
  IAutoMovieInstantNamed,
  IAutoMovieInstantReference,
  IAutoMovieStagingBound,
  IAutoMovieStagingCondition,
  IAutoMovieStagingGroup,
  IAutoMovieStagingMeasure,
} from "@automovie/interface";
import type * as motions from "@automovie/motions";
import type { IAutoMovieMotionStance } from "@automovie/motions";

import type { IPlaygroundStaging } from "../../playground/structures/IPlaygroundStaging";
import type { IScene } from "../structures/IScene";
import type { IScenePart } from "../structures/IScenePart";

/**
 * Words in which a scene is written: its record, its parts, acts of the public builders, and the
 * frames and moments that they take.
 *
 * They hold no motion. What a body does is a staged case or a builder of `@automovie/motions`.
 */
export namespace StageBuild {
  /** What the record says of a scene beside its parts. */
  export interface IAbout extends Pick<IScene, "id" | "title" | "summary" | "setting" | "practicalLights" | "featured" | "hidden"> {
    /** Who is in it: the player of a part or the performer of a composition, and the role. */
    readonly roles: Readonly<Record<string, string>>;

    /** Where the camera stands when it opens. Three quarters from the front when absent. */
    readonly view?: IScene.ICamera["view"];
    readonly distance?: number;
  }

  /** The record of a scene. */
  export function scene(
    { roles, view = "three-quarter", distance, ...about }: IAbout,
    parts: readonly IScenePart[],
    takes: readonly Pick<IScene.ITake, "label" | "bodies">[] = [{ label: "Staged take" }],
  ): IScene {
    return {
      ...about, parts, takes: [...takes], composition: null, needs: [],
      cast: Object.entries(roles).map(([subject, role]) => ({ subject, role })),
      camera: { view, ...(distance === undefined ? {} : { distance }) },
    };
  }

  /** A scene of one staging, in which one thing leads to another. */
  export function story(
    about: IAbout,
    composition: IPlaygroundStaging,
    expects: readonly IAutoMovieStagingCondition[] = [],
    takes?: readonly Pick<IScene.ITake, "label" | "bodies">[],
  ): IScene {
    return scene(about, [{ id: about.id, plays: { type: "composition", composition, expects } }], takes);
  }

  /** Cases that one player shows one after the other at one place. */
  export function shows(
    player: string,
    person: string,
    at: IScenePart.IPlace,
    names: readonly [string, ...string[]],
    from?: number,
  ): readonly IScenePart[] {
    return names.map((name, index) => ({
      id: names.length === 1 ? player : `${player} ${index + 1}`, player, at,
      ...(index > 0 || from === undefined ? {} : { from }), plays: { type: "case", name, person },
    }));
  }

  type Motions = typeof motions;
  type Builder<Owner extends keyof Motions, Verb extends keyof Motions[Owner]> =
    Motions[Owner][Verb] extends (props: infer Props) => IAutoMovieStagingGroup ? Props : never;

  /** What the act or the staging says itself. */
  type Started = "id" | "location" | "from" | "until";
  type Remaining<Props> = Props extends unknown ? Omit<Props, Started> : never;

  /**
   * An act of a public builder, whose props the types check.
   *
   * @param bodies Whoever acts in it, for the lanes of the timeline.
   * @param when When it begins and what calls it off. After the act before of the same bodies when absent.
   */
  export function act<Owner extends keyof Motions & string, Verb extends keyof Motions[Owner] & string>(
    id: string,
    bodies: IPlaygroundStaging.IAct["bodies"],
    owner: Owner,
    verb: Verb,
    props: Remaining<Builder<Owner, Verb>>,
    when: Pick<IPlaygroundStaging.IAct, "from" | "until"> = {},
  ): IPlaygroundStaging.IAct {
    return { id, name: `${owner}.${verb}`, bodies, props: { ...props }, ...when };
  }

  /** The stance of an act beside which another one says how the body stands, or nobody does. */
  export const UNSTATED: IAutoMovieMotionStance = { bearings: [], balanced: [], root: null, named: [], joints: [], free: [] };

  /** At one place, tilted by no more than some degrees and turned about the vertical as it likes. */
  export function tilted(degrees: number): IAutoMovieDirections {
    const bounded = { type: "bounded", least: -degrees, most: degrees } as const;
    return { turnX: bounded, turnY: { type: "open" }, turnZ: bounded };
  }

  /** The begin of the staging of a composition. */
  export const OPENS: IAutoMovieInstantNamed = { type: "instant", id: "opens" };

  /** A moment, or some seconds after it, such as `takes/end`. */
  export function at(id: string, offset?: number): IAutoMovieInstantNamed {
    return { type: "instant", id, ...(offset === undefined ? {} : { offset }) };
  }

  /** A link or a site of a body, or its root. */
  export function on(body: string, frame?: string): IAutoMovieFrameBody {
    return { type: "body", body, ...(frame === undefined ? {} : { frame }) };
  }

  /** A frame beside another one, metres or lengths of a body along the axes of that one, turned by degrees about one of them. */
  export function beside(
    from: IAutoMovieFrameReference,
    shift?: IAutoMovieFrameOffset.IShift,
    turn: { readonly about: "x" | "y" | "z"; readonly degrees: number } = { about: "y", degrees: 0 },
  ): IAutoMovieFrameOffset {
    const half: number = (turn.degrees * Math.PI) / 360;
    return {
      type: "offset", from,
      by: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: Math.cos(half), [turn.about]: Math.sin(half) } },
      ...(shift === undefined ? {} : { shift }),
    };
  }

  /** A site seen from inside its body, since the normals of two sites that touch oppose each other. */
  export function facing(site: IAutoMovieFrameReference): IAutoMovieFrameOffset {
    return { type: "offset", from: site, by: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 1, w: 0 } } };
  }

  /** A frame as it stands in the world at a moment. */
  export function held(frame: IAutoMovieFrameReference, moment: IAutoMovieInstantReference): IAutoMovieFrameHeld {
    return { type: "held", frame, at: moment };
  }

  /** What a scene demands: a measure lies within bounds at a moment. */
  export function expects(
    id: string,
    when: IAutoMovieInstantReference,
    measure: IAutoMovieStagingMeasure,
    within: IAutoMovieStagingBound,
  ): IAutoMovieStagingCondition {
    return { type: "condition", id, location: LOCATION, required: true, when: { type: "moment", at: when }, that: { type: "within", measure, within } };
  }
}

const LOCATION: IAutoMovieCompilerLocation = { file: "gallery/src/scenes/data/StageBuild.ts", line: 1, column: 1 };
