import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { kindsOf } from "../../../internal/authored-measures/kindsOf";
import { TABLEWARE_MODELS } from "../../../internal/tableware-geometry/TABLEWARE_MODELS";
import { TABLEWARE_REFERENCE } from "../../../internal/tableware-geometry/TABLEWARE_REFERENCE";
import { TABLEWARE_UNITS } from "../../../internal/tableware-geometry/TABLEWARE_UNITS";
import { createTablewareArchetype } from "../../../internal/tableware-geometry/createTablewareArchetype";

/**
 * Constructs ceramic plates, platters and saucers with stacking and carrying
 * contacts.
 */
export namespace AutoMovieArchetypeTableware {
  /**
   * Build a ceramic plate, platter or saucer with its foot at model Y zero.
   *
   * A level floor lies on the foot, and a straight wall flares from there to the
   * rim. Plate and saucer are round; a platter is a rectangle with cut corners,
   * its long side along X. Another piece of the same size stands in it, higher
   * by the thickness.
   *
   * @param params Source location, shape, optional scene ID, a model or the
   *   author's own sizes.
   * @param seed Numeric seed for an omitted model of a plate or platter.
   * @returns The tableware model declaration.
   */
  export function create(
    params: AutoMovieArchetypeTableware.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeTableware.Affordance,
    AutoMovieArchetypeTableware.Dimension
  > {
    return createTablewareArchetype(params, seed);
  }

  /**
   * The kinds:
   *
   * - `plate`: a round plate.
   * - `platter`: a rectangular serving platter.
   * - `saucer`: a round saucer.
   */
  export type Kind = "plate" | "platter" | "saucer";

  /** Admitted shapes in plate, platter and saucer gallery order. */
  export const KINDS: readonly Kind[] = kindsOf<Kind>({
    plate: true,
    platter: true,
    saucer: true,
  });

  /**
   * The affordance ids. The piece rests on its underside at the origin:
   *
   * - `top`: the floor inside, one `thickness` above the table, an unrotated
   *   stack-top whose footprint is the floor's outline, where food or another
   *   piece is set.
   * - `leftRim`, `rightRim`: the rim at the `+X` and `-X` ends, handles the
   *   fingers pinch from above in a precision grip across the `thickness`. Each
   *   frame has `+Y` up and `+X` along the edge; its two faces make the grasp
   *   repeat after half a turn.
   * - `underside`: the foot at the origin, a surface whose `+Y` points down, the
   *   foot's length along `X` by its width along `Z`, set on a table.
   */
  export type Affordance = "top" | "leftRim" | "rightRim" | "underside";

  /**
   * The free dimensions, metres unless stated:
   *
   * - `diameter`: a plate or a saucer across its rim.
   * - `length`, `width`: a platter's rim along X and along Z.
   * - `height`: the rim above the table.
   * - `foot`: a plate's or a saucer's foot; six tenths of the diameter when
   *   absent.
   * - `footLength`, `footWidth`: a platter's foot along X and along Z; absent,
   *   three tenths of the width less than the rim.
   * - `corner`: the length cut from each side of a platter at its corners.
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
   * Source location, shape and optional scene ID, model and applicable finite
   * fixed measurements.
   */
  export type IParams = {
    [K in Kind]: IKindParams<K>;
  }[Kind];

  /** One kind's parameters, offering only the models that kind reads. */
  export interface IKindParams<K extends Kind> extends Partial<
    Record<Dimension, number>
  > {
    /** Where the production declares this model. */
    location?: IAutoMovieCompilerLocation;

    /** Selects the body footprint and the applicable measurement table. */
    kind: K;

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
    plate: "specimen" | "sidePlate" | "dinnerPlate" | "joyn27" | "sunnyDay27";

    /** The rectangular serving platter models, or the author's own platter. */
    platter: "specimen" | "serving27" | "loft34" | "midas33";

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
}
