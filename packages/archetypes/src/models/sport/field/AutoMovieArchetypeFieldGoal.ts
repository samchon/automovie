import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { FIELD_GOAL_KINDS } from "../../../internal/field-and-court/FIELD_GOAL_KINDS";
import { createFieldGoalArchetype } from "../../../internal/field-and-court/createFieldGoalArchetype";
import type { AutoMovieArchetypeGoal } from "./AutoMovieArchetypeGoal";

/** The goal of a field sport or of ice hockey: a mouth of two posts and a crossbar with a net. */
export namespace AutoMovieArchetypeFieldGoal {
  /**
   * A rectangular field, court or ice goal with a scoring opening.
   *
   * Two posts and a crossbar stand in the XY plane. The field faces +Z, and
   * mouth marks the scoring aperture. Behind it a net hangs on stays, unless
   * `pocket` is `null`. The net stops a ball, and with a measured `mesh` it hangs
   * limp and gives under it.
   *
   * @param params The sport, the goal's mass and any size the author fixes
   *   within the sport's band.
   * @param seed Draws the sizes left out.
   * @returns The model declaration.
   */
  export function create(
    params: AutoMovieArchetypeFieldGoal.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeFieldGoal.Affordance,
    AutoMovieArchetypeGoal.Dimension
  > {
    return createFieldGoalArchetype(params, seed);
  }

  /**
   * The dimensions this producer draws or derives, in metres unless the draw
   * records kilograms.
   */
  export type Dimension = "bar" | "height" | "lean" | "mass" | "slope" | "width";

  /**
   * The affordance ids:
   *
   * - `crossbar`: the crossbar, a bar gripped in a power grip along its whole
   *   length, the mouth's `width` plus both posts. Its frame sits on the bar's
   *   axis above the mouth's middle, with `+X` along the bar and `+Y` along
   *   `+Z`, the field's side. An ice hockey or lacrosse pipe gives the same
   *   grasp at any turn; a square bar repeats it after half a turn.
   * - `leftPost`, `rightPost`: the posts on `+X` and `-X`, each a bar gripped in
   *   a power grip over its height from the ground to the crossbar's lower
   *   edge. Each frame sits on the post's axis halfway up it, with `+X` up the
   *   post and `+Y` along `+Z`; the hand wraps the post's section (`bar`).
   * - `mouth`: the scoring opening in the goal's plane `Z = 0`, an unrotated
   *   frame at the ground's middle between the posts. The opening is `width`
   *   along `X` and `height` up from the ground.
   * - `Hem`, with a measured `mesh` only: where the net is tied to the crossbar, the
   *   posts, the stays and the ground behind.
   */
  export type Affordance = "crossbar" | "leftPost" | "mouth" | "rightPost" | Hem;

  /**
   * The edges at which the net is tied: under the crossbar, at the crest behind it and
   * along the ground at the rear, and on each side at the post, the top, the rear and
   * the ground.
   */
  export type Hem =
    | "hemCrossbar"
    | "hemCrest"
    | "hemFoot"
    | `hem${"Post" | "Top" | "Rear" | "Side"}${"Left" | "Right"}`;

  /** Goals of the same rectangular frame family, in catalogue order. */
  export const KINDS: readonly Kind[] = FIELD_GOAL_KINDS;

  /**
   * The sport whose goal supplies the geometry and bands:
   *
   * - `footballGoal`: a football goal.
   * - `fieldHockeyGoal`: a field hockey goal.
   * - `iceHockeyGoal`: an ice hockey goal, of round pipe.
   * - `lacrosseGoal`: a lacrosse goal, of round pipe.
   * - `handballGoal`: a handball goal.
   */
  export type Kind =
    | "footballGoal"
    | "fieldHockeyGoal"
    | "iceHockeyGoal"
    | "lacrosseGoal"
    | "handballGoal";

  /** The net behind a goal and the stays it hangs on, metres. */
  export interface IPocket {
    /** How far behind the mouth the net stands on the ground, at least `crest`. */
    base: number;

    /** How far behind the crossbar the net's top reaches. */
    crest: number;

    /** The width of a mesh and of its twine. */
    pitch: number;
    twine: number;

    /** The stays' radius. */
    stay: number;
  }

  /** What this family takes beside the dimensions every goal shares. */
  export interface IOwn {
    /** Sizes in place of the sport's authored net, or `null` for no net. */
    pocket?: Partial<IPocket> | null;

    /** What was measured of the net. Absent, it hangs still. */
    mesh?: AutoMovieArchetypeGoal.IMesh;
  }

  /** The author states the mass; the sport's bands hold the sizes left out. */
  export interface IParams extends IOwn, Pick<
    AutoMovieArchetypeGoal.IParams,
    "id" | "width" | "height" | "bar" | "mass"
  > {
    location?: IAutoMovieCompilerLocation;

    /** The whole goal's mass, kilograms. */
    mass: number;

    /** The sport profile. */
    kind: Kind;

    /**
     * `published`, the rules' mouth and posts, when absent; a `specimen` is a
     * street or a children's goal whose `width`, `height` and `bar` the author
     * states.
     */
    sizes?: "published" | "specimen";
  }
}
