import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieModelValue,
  IAutoMovieModelYieldSheet,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import type { PartMeasure } from "../../../internal/animal-parts/PartMeasure";
import{ kindsOf } from "../../../internal/authored-measures/kindsOf";
import { declareFieldGoalPart } from "../../../internal/sport-parts/declareFieldGoalPart";
import { FIELD_GOAL_BANDS } from "../../../internal/field-and-court/FIELD_GOAL_BANDS";
import { FIELD_GOAL_UNITS } from "../../../internal/field-and-court/FIELD_GOAL_UNITS";
import { createFieldGoalArchetype } from "../../../internal/field-and-court/createFieldGoalArchetype";
import { detailFieldGoal } from "../../../internal/field-and-court/detailFieldGoal";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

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
   * Use `detail: "high"` for square bars with rolled corners, or round posts in ground sleeves.
   *
   * @param params The goal's mass, and either the sport whose goal it is or the
   *   mouth and the bars of a goal of no sport.
   * @param seed Draws the sizes left out.
   * @returns The model declaration.
   */
  export function create(
    params: AutoMovieArchetypeFieldGoal.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeFieldGoal.Affordance,
    AutoMovieArchetypeFieldGoal.Dimension
  > {
    const { detail, ...goal } = params;
    return detailFieldGoal(createFieldGoalArchetype(goal, seed), detail);
  }

  /**
   * The sizes, metres unless stated:
   *
   * - `width`, `height`: the mouth between the posts and under the crossbar.
   * - `bar`: the section of the posts and the crossbar.
   * - `lean`, `slope`: how far the rear net leans over its height and its length up
   *   that slope, both worked out from `pocket`.
   * - `mass`: the whole goal's, kilograms.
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

  /**
   * The sport whose goal gives what the author leaves out: the mouth, the bars, the
   * frame's section and colour, and the net.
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

  /** What has a color of its own: the `frame` of posts and crossbar, each `stay` and the `net`. */
  export type Colored = "frame" | "stay" | "net";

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

  /** How the posts and the crossbar are made. */
  export interface IFrame {
    /** Round pipe or square bar. */
    section: "round" | "square";
  }

  /**
   * What was measured of a net, which then hangs limp where it is tied and gives under
   * a ball.
   */
  export interface IMesh extends Pick<
    IAutoMovieModelYieldSheet,
    "fabric" | "source"
  > {
    /**
     * Mass of the net with its twine, kilograms per square metre of its face.
     *
     * @exclusiveMinimum 0
     */
    weight: number;
  }

  /**
   * The author states the mass, and without a `kind` the `width`, the `height` and
   * the `bar` too. A frame and a net left out are then those of a football goal.
   */
  export interface IParams
    extends
      Partial<Record<Exclude<Dimension, "lean" | "slope">, number>>,
      Partial<IFrame>,
      AutoMovieArchetypeDetail.IOptions {
    location?: IAutoMovieCompilerLocation;

    /** Colors in place of the authored ones, as `#rrggbb`; the frame has that of its sport. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    /** The model's id, unique in a scene; `fieldGoal` when absent. */
    id?: string;

    /** The whole goal's mass, kilograms. */
    mass: number;

    /** The sport whose goal it is; a street or a children's goal has none. */
    kind?: Kind;

    /** Sizes in place of the estimated net, or `null` for no net. */
    pocket?: Partial<IPocket> | null;

    /** What was measured of the net. Absent, it hangs still. */
    mesh?: IMesh;
  }

  /** The unit of each size. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    FIELD_GOAL_UNITS;

  /** The mouth and the bars that each sport's rules give. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelValue>>>>
  > = FIELD_GOAL_BANDS;

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = {
    kind: kindsOf<Kind>({
      footballGoal: true,
      fieldHockeyGoal: true,
      iceHockeyGoal: true,
      lacrosseGoal: true,
      handballGoal: true,
    }),
  } as const;

  /** Reference measurements for each kind, in metres and kilograms. */
  export const REFERENCE = {
    footballGoal: { mass: 100 },
    fieldHockeyGoal: { mass: 50 },
    iceHockeyGoal: { mass: 30, bar: 0.05 },
    lacrosseGoal: { mass: 20 },
    handballGoal: { mass: 30 },
  } as const;

  /** A rectangular field goal as one part, metres and kilograms. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "lean" | "slope" | "mass">, PartMeasure>>> {
    readonly kind?: Kind;
    readonly section?: IFrame["section"];
    readonly massKg?: PartMeasure;
    readonly pocket?: Partial<IPocket> | null;
    readonly hemEdges?: boolean;
    /** Measured netting hangs from the frame's hems. Absent, the panels stay rigid. */
    readonly mesh?: IMesh;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /**
   * Declare a rectangular field, court or ice goal as one part in the XY plane facing `+Z`.
   *
   * Exposes `mouth`, `crossbar`, `leftPost`, `rightPost` and optional hem edge sites.
   */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareFieldGoalPart(params);
  }
}
