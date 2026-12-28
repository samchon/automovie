import type {
  AutoMovieAcousticMaterial,
  AutoMovieModelMaterial,
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { kindsOf } from "../../../internal/authored-measures/kindsOf";
import { dressModel } from "../../../internal/detail-forms/dressModel";
import { declareTablewarePart } from "../../../internal/household-parts/declareTablewarePart";
import type { IObjectPart } from "../../../internal/object-parts/IObjectPart";
import { TABLEWARE_FORMS } from "../../../internal/tableware-geometry/TABLEWARE_FORMS";
import { TABLEWARE_MODELS } from "../../../internal/tableware-geometry/TABLEWARE_MODELS";
import { TABLEWARE_REFERENCE } from "../../../internal/tableware-geometry/TABLEWARE_REFERENCE";
import { TABLEWARE_UNITS } from "../../../internal/tableware-geometry/TABLEWARE_UNITS";
import { createTablewareArchetype } from "../../../internal/tableware-geometry/createTablewareArchetype";
import { detailTableware } from "../../../internal/tableware-geometry/detailTableware";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/**
 * Constructs plates, platters, saucers and other flat pieces with stacking and
 * carrying contacts.
 */
export namespace AutoMovieArchetypeTableware {
  /**
   * Build a plate, a platter, a saucer or a piece of other parts with its foot at
   * model Y zero.
   *
   * A level floor lies on the foot, and a straight wall flares from there to the
   * rim. Plate and saucer are round; a platter is a rectangle with cut corners,
   * its `length` along X. Another piece of the same size stands in it, higher
   * by the thickness.
   *
   * @example
   *   // A turned wooden dish.
   *   const dish = AutoMovieArchetypeTableware.create({
   *     location,
   *     form: {
   *       name: "wooden dish",
   *       outline: "round",
   *       material: "wood",
   *       acoustic: "wood",
   *       color: "#9a6b3f",
   *     },
   *     diameter: 0.3,
   *     height: 0.05,
   *     thickness: 0.012,
   *     mass: 0.6,
   *   });
   *
   * @param params Source location, the kind or the piece's own form, optional
   *   scene ID, a model or the author's own sizes.
   * @param seed Numeric seed for an omitted model of a plate or platter.
   * @returns The tableware model declaration.
   */
  export function create(
    { detail, ...params }: AutoMovieArchetypeTableware.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeTableware.Affordance,
    AutoMovieArchetypeTableware.Dimension
  > {
    const { outline } = params.form ?? FORMS[params.kind];
    return dressModel(createTablewareArchetype(params, seed), detail, [], () =>
      detailTableware(outline),
    );
  }

  /**
   * The kinds:
   *
   * - `plate`: a round plate.
   * - `platter`: a rectangular serving platter.
   * - `saucer`: a round saucer.
   */
  export type Kind = "plate" | "platter" | "saucer";

  /** The admitted kinds. */
  export const KINDS: readonly Kind[] = kindsOf<Kind>({
    plate: true,
    platter: true,
    saucer: true,
  });

  /** The outline, matter and look of each named kind. */
  export const FORMS: Readonly<Record<Kind, IForm>> = TABLEWARE_FORMS;

  /** What makes a flat piece what it is, whether or not a kind names it. */
  export interface IForm {
    /** What the piece is called. */
    name: string;

    /** `round`, or `rectangular` with its corners cut. */
    outline: "round" | "rectangular";

    /** What the piece is of. */
    material: AutoMovieModelMaterial;

    /** What it sounds like when it is set down. */
    acoustic: AutoMovieAcousticMaterial;

    /** Its color, as `#rrggbb`. */
    color: string;
  }

  /**
   * The affordance ids. The piece rests on its underside at the origin:
   *
   * - `top`: the floor inside, one `thickness` above the table, an unrotated
   *   stack-top whose footprint is the floor's outline, where food or another
   *   piece is set.
   * - `leftEdge`, `rightEdge`: the rim at the `+X` and `-X` ends, handles the
   *   fingers pinch from above in a precision grip across the `thickness`. Each
   *   frame has `+Y` up and `+X` along the edge; its two faces make the grasp
   *   repeat after half a turn.
   * - `underside`: the foot at the origin, a surface whose `+Y` points down, the
   *   foot's length along `X` by its width along `Z`, set on a table.
   */
  export type Affordance = "top" | "leftEdge" | "rightEdge" | "underside";

  /**
   * The free dimensions, metres unless stated:
   *
   * - `diameter`: a round piece across its rim.
   * - `length`, `width`: a rectangular piece's rim along X and along Z.
   * - `height`: the rim above the table.
   * - `foot`: a round piece's foot; six tenths of the diameter when absent.
   * - `footLength`, `footWidth`: a rectangular piece's foot along X and along Z;
   *   absent, three tenths of the width less than the rim.
   * - `corner`: the length cut from each side of a rectangular piece at its
   *   corners.
   * - `thickness`: the floor's and the wall's, measured upright.
   * - `mass`: kilograms.
   */
  export type Dimension =
    | "diameter"
    | "length"
    | "width"
    | "height"
    | "foot"
    | "footLength"
    | "footWidth"
    | "corner"
    | "thickness"
    | "mass";

  /** Unit table shared by the catalogue figures and the reference. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    TABLEWARE_UNITS;

  /**
   * Source location, a kind or a form of the piece's own and optional scene ID,
   * model and applicable finite fixed measurements.
   */
  export type IParams = AutoMovieArchetypeDetail.IOptions & (
    | {
        [K in Kind]: IKindParams<K>;
      }[Kind]
    | IFormedParams
  );

  /**
   * A piece by its own form, such as a slate board or a tin plate. Its author
   * states its outline's sizes, the height, the thickness and the mass; the foot
   * follows from them when absent.
   */
  export interface IFormedParams extends Partial<Record<Dimension, number>> {
    /** Never present: the form is stated instead. */
    kind?: never;

    /** The piece's outline, matter and look. */
    form: IForm;

    /** Its color in place of its form's, as `#rrggbb`. */
    color?: string;

    /** Where the production declares this model. */
    location?: IAutoMovieCompilerLocation;

    /** Never present: the author states the sizes. */
    model?: never;

    /** Scene object ID, defaulting to `tableware`. */
    id?: string;
  }

  /** One kind's parameters, offering only the models that kind reads. */
  export interface IKindParams<K extends Kind> extends Partial<
    Record<Dimension, number>
  > {
    /** Where the production declares this model. */
    location?: IAutoMovieCompilerLocation;

    /** Which piece. */
    kind: K;

    /** Never present: the kind states the form. */
    form?: never;

    /** Its color in place of its form's, as `#rrggbb`. */
    color?: string;

    /**
     * A round plate's or a platter's read model, or `specimen` for the author's
     * own sizes; drawn from the seed when absent. A saucer has none.
     */
    model?: IKindModels[K];

    /** Scene object ID, defaulting to `tableware`. */
    id?: string;
  }

  /** Correlated dimensions and mass of one round plate or platter model. */
  export type Figures = Readonly<Partial<Record<Dimension, number>>>;

  /**
   * The read model names each kind selects from in `MODELS`, `never` for a kind
   * without read models.
   */
  export interface IKindModels {
    /** The round plate models, or the author's own plate. */
    plate: keyof typeof TABLEWARE_MODELS.plate | "specimen";

    /** The rectangular serving platter models, or the author's own platter. */
    platter: keyof typeof TABLEWARE_MODELS.platter | "specimen";

    /** None: a saucer takes its sizes from its author or the reference. */
    saucer: never;
  }

  /**
   * Round plates `sidePlate`, `dinnerPlate`, `joyn27` and `sunnyDay27`,
   * platters `serving27`, `loft34` and `midas33`, and an author's `specimen`.
   */
  export type Model = IKindModels[Kind];

  /**
   * Whole round-plate and platter measurements. Each row keeps one model's
   * dimensions with its recorded mass.
   */
  export const MODELS: Readonly<{
    [K in Kind]?: Readonly<
      Record<Exclude<IKindModels[K], "specimen">, Figures>
    >;
  }> = TABLEWARE_MODELS;

  /** What each kind measures where neither its author nor its model says it. */
  export const REFERENCE: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, number>>>>
  > = TABLEWARE_REFERENCE;

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = { kind: KINDS } as const;

  /** Scalar measurement or symbolic expression bound to an enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** Kind, model, sizes, matter and mass of a flat piece. A size that its outline lacks is not read. */
  export type IPartParams = IPlatePartParams | IPlatterPartParams | ISaucerPartParams;

  /** A round plate as a part. */
  export interface IPlatePartParams extends IPartSizes {
    /** Selects the plate, also when absent. */
    readonly kind?: "plate";

    /** The recorded plate that gives the sizes its author leaves out; `dinnerPlate` when absent. */
    readonly model?: Exclude<IKindModels["plate"], "specimen">;
  }

  /** A rectangular serving platter as a part. */
  export interface IPlatterPartParams extends IPartSizes {
    /** Selects the platter. */
    readonly kind: "platter";

    /** The recorded platter that gives the sizes its author leaves out; `serving27` when absent. */
    readonly model?: Exclude<IKindModels["platter"], "specimen">;
  }

  /** A round saucer as a part. No saucer is recorded. */
  export interface ISaucerPartParams extends IPartSizes {
    /** Selects the saucer. */
    readonly kind: "saucer";

    /** Never present: no saucer is recorded. */
    readonly model?: never;
  }

  /** Sizes, matter and mass of any flat piece. */
  export interface IPartSizes
    extends Readonly<Partial<Record<Exclude<Dimension, "mass">, PartMeasure>>> {
    /** What it is made of; ceramic when absent. */
    readonly matter?: IObjectPart.Matter;

    /**
     * Mass, kilograms. Absent, a recorded piece has its own mass and any other one weighs by
     * its matter.
     */
    readonly kg?: number;

    /** Its color, as `#rrggbb`; that of its matter when absent. */
    readonly color?: string;
  }

  /**
   * Declare a flat piece standing on the origin.
   *
   * It has `top`, the floor inside, `underside`, and `leftEdge` and `rightEdge`, the rim at
   * its `+X` and `-X` ends. A round piece whose wall leans out by at least its height takes
   * another one of its size on its floor.
   *
   * @param params What differs from the recorded dinner plate.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareTablewarePart(params, MODELS, REFERENCE);
  }
}
