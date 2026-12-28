import type {
  AutoMovieModelMaterial,
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMovieModelLimit,
  IAutoMovieModelValue,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import type { PartMeasure } from "../../../internal/animal-parts/PartMeasure";
import { kindsOf } from "../../../internal/authored-measures/kindsOf";
import { BALL_BUILD_BANDS } from "../../../internal/ball-equipment/BALL_BUILD_BANDS";
import { BALL_BUILD_FORMS } from "../../../internal/ball-equipment/BALL_BUILD_FORMS";
import { BALL_BUILD_REFERENCE } from "../../../internal/ball-equipment/BALL_BUILD_REFERENCE";
import { BALL_BUILD_RULES } from "../../../internal/ball-equipment/BALL_BUILD_RULES";
import { BALL_BUILD_UNITS } from "../../../internal/ball-equipment/BALL_BUILD_UNITS";
import { createBall } from "../../../internal/ball-equipment/createBall";
import { detailBall } from "../../../internal/ball-equipment/detailBall";
import type { IBallTraits } from "../../../internal/sport-parts/IBallTraits";
import { declareBallPart } from "../../../internal/sport-parts/declareBallPart";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** Balls of the ball sports, from a football to a golf ball, and the ice hockey puck. */
export namespace AutoMovieArchetypeBall {
  /**
   * A ball or puck, resting on the floor at the origin. An oval ball lies with
   * its long axis along X, and a puck lies flat.
   *
   * Use `detail: "high"` for the panels, strips, channels, seams, stitches or laces of the
   * kind, the dimples of a golf ball, the three tapered holes of a bowling ball or the
   * knurled side of a puck. A ball of a smooth kind looks the same in both.
   *
   * @param params The kind or the form, and any dimensions the author fixes.
   * @param seed Supply a seed for any unfixed choices or measurements.
   * @returns The model declaration.
   */
  export function create(
    params: AutoMovieArchetypeBall.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeBall.Affordance,
    AutoMovieArchetypeBall.Dimension
  > {
    const { detail, ...ball } = params;
    return detailBall(createBall(ball, seed), ball.kind, detail);
  }

  /**
   * The kinds of ball, by sport, each with its rule's size and mass:
   * `football`, `futsal`, `basketball`, `volleyball`, `handball`, `tennis`,
   * `tableTennis`, `padel`, `squash`, `baseball`, `softball`, `golf`,
   * `cricket`, `bowling`, `pool`, `fieldHockey` and `lacrosse` are round;
   * `rugby` and `americanFootball` are oval; `puck` is an ice hockey puck.
   */
  export type Kind =
    | "football"
    | "futsal"
    | "basketball"
    | "volleyball"
    | "handball"
    | "tennis"
    | "tableTennis"
    | "padel"
    | "squash"
    | "baseball"
    | "softball"
    | "golf"
    | "cricket"
    | "bowling"
    | "pool"
    | "rugby"
    | "americanFootball"
    | "fieldHockey"
    | "lacrosse"
    | "puck";

  /** What a ball is made of, by which its sizes and its contacts follow. */
  export interface IForm {
    /** Its outline: round every way, drawn out along one axis, or a flat disc. */
    readonly shape: "sphere" | "oval" | "disc";

    /** Whether air fills it; solid all through when absent. */
    readonly hollow?: boolean;

    /** How thick its wall is, metres; a thin shell when absent. */
    readonly wall?: number;

    /** Whether it rings when struck; a soft one is damped within a period. */
    readonly hard?: boolean;

    /** What it is made of, `composite` when absent. */
    readonly material?: AutoMovieModelMaterial;

    /** The cover it lies on the ground with, where it is another matter. */
    readonly rests?: AutoMovieModelMaterial;

    /** Its measured normal restitution, where no rule states a rebound. */
    readonly restitution?: number;

    /** Its flat colour, `#rrggbb`. */
    readonly color?: string;
  }

  /** What each kind is made of. */
  export const FORMS: Readonly<Record<Kind, IForm>> = BALL_BUILD_FORMS;

  /**
   * The affordance ids:
   *
   * - `grip`: the ball as a hand or two take it, at its centre, its height off
   *   the floor the aperture: the diameter, a puck's thickness.
   * - `top`: its highest point, facing up.
   * - `edge`: a disc's side at half its thickness on `+Z`, which a stick strikes,
   *   as wide as its diameter and as deep as its thickness.
   */
  export type Affordance = "grip" | "top" | "edge";

  /**
   * The free dimensions:
   *
   * - `diameter`: metres; an oval ball's across its middle.
   * - `circumference`: once round the ball, an oval ball's round its middle,
   *   metres. A puck has none. State this or the diameter; the compiler finds
   *   the other one, and holds either to what the rule measures.
   * - `length`: an oval ball's along its long axis, a puck's thickness, metres.
   * - `mass`: kilograms.
   * - `wall`: how thick a hollow ball is, metres. A ball of a kind whose wall was
   *   not measured turns as a thin shell where none is stated.
   * - `rebound`: how high the ball comes back from its rule's drop, metres, on the
   *   kinds whose rule states one.
   */
  export type Dimension =
    | "diameter"
    | "circumference"
    | "length"
    | "mass"
    | "wall"
    | "rebound";

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = BALL_BUILD_UNITS;

  /**
   * The parameters: the kind, and any free dimension fixed to a value its rule
   * admits or to a specimen's own.
   */
  export interface IParams
    extends
      Partial<Record<Dimension, number>>,
      AutoMovieArchetypeDetail.IOptions {
    location?: IAutoMovieCompilerLocation;

    /** Which sport's ball; without one the author states its sizes. */
    kind?: Kind;

    /**
     * What it is made of, such as a hollow oval; its kind's of `FORMS` when
     * absent, and a solid sphere where there is no kind either.
     */
    form?: IForm;

    /**
     * The normal restitution on the staged ground, 0 to 1, in place of a
     * `rebound`.
     *
     * @minimum 0
     * @maximum 1
     */
    restitution?: number;

    /**
     * The rolling resistance coefficient on the staged ground, 0 to 1.
     *
     * @minimum 0
     * @maximum 1
     */
    rolling?: number;

    /**
     * Whose sizes: the rule's, or those of the author's own `specimen`, which
     * states each of them; `published` when absent.
     */
    sizes?: "published" | "specimen";

    /** Its colour, `#rrggbb`; its form's when absent. */
    color?: string;

    /** The model's id, unique in a scene; `ball` when absent. */
    id?: string;
  }

  /** The band of each free dimension, by kind. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand | IAutoMovieModelValue>>>>
  > = BALL_BUILD_BANDS;

  /** The sizes a rule bounds on one side only, by kind. */
  export const RULES: Readonly<
    Partial<
      Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelLimit<Dimension>>>>>
    >
  > = BALL_BUILD_RULES;

  /** The figure of each size of `RULES` whose author states none, by kind. */
  export const REFERENCE: Readonly<
    Partial<Record<Kind, Readonly<Partial<Record<Dimension, number>>>>>
  > = BALL_BUILD_REFERENCE;

  /** What an author may state of any ball that is one part. */
  export interface IPartSizes extends IBallTraits {
    /** Across the ball, an oval one's across its middle, metres. */
    readonly diameter?: PartMeasure;

    /**
     * Once round the ball, an oval one's round its middle, metres. It counts where the
     * diameter is stated too.
     */
    readonly circumference?: PartMeasure;

    /** An oval ball's along its long axis or a disc's thickness, metres. */
    readonly length?: PartMeasure;
    readonly massKg?: PartMeasure;
    readonly material?: string;
  }

  /**
   * A ball of a sport, whose rule gives every size that its author leaves out.
   *
   * Its color, its wall, how it comes back and its surface are those of its kind when absent.
   */
  export interface IKindPartParams extends IPartSizes {
    readonly kind: Kind;
  }

  /** A ball of no sport, whose author states how large and how heavy it is. */
  export interface ISpecimenPartParams extends IPartSizes {
    readonly kind?: undefined;

    /** Its outline; a sphere when absent. An oval or a disc needs its `length`. */
    readonly shape?: IForm["shape"];

    /** Whether it is a skin round air; as its `wall` says when absent. */
    readonly hollow?: boolean;
    readonly diameter: PartMeasure;
    readonly massKg: PartMeasure;
  }

  export type IPartParams = IKindPartParams | ISpecimenPartParams;

  /**
   * Declare a ball or a puck as one part that rests with its lowest point on `base`.
   *
   * An oval ball lies with its long axis along `X`, and a puck lies flat. The sites are those
   * of the ball that {@link create} makes: `grip` in its middle, `top`, and a puck's `edge`.
   *
   * @param params The kind or the sizes; a football when absent.
   */
  export function part(
    params: IPartParams = { kind: "football" },
  ): IAutoMoviePartAssembly {
    return declareBallPart(params);
  }

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = {
    kind: kindsOf<Kind>({
      football: true,
      futsal: true,
      basketball: true,
      volleyball: true,
      handball: true,
      tennis: true,
      tableTennis: true,
      padel: true,
      squash: true,
      baseball: true,
      softball: true,
      golf: true,
      cricket: true,
      bowling: true,
      pool: true,
      rugby: true,
      americanFootball: true,
      fieldHockey: true,
      lacrosse: true,
      puck: true,
    }),
  } as const;
}
