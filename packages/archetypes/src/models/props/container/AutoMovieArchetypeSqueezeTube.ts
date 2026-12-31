import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMovieModelYieldSqueeze,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { kindsOf } from "../../../internal/authored-measures/kindsOf";
import { declareSqueezeTubePart } from "../../../internal/container-parts/declareSqueezeTubePart";
import { dressModel } from "../../../internal/detail-forms/dressModel";
import { GROOMING_PROP_DRAW_MODELS } from "../../../internal/handheld-accessories/GROOMING_PROP_DRAW_MODELS";
import { GROOMING_PROP_DRAW_TUBE_LENGTHS } from "../../../internal/handheld-accessories/GROOMING_PROP_DRAW_TUBE_LENGTHS";
import { GROOMING_PROP_DRAW_UNITS } from "../../../internal/handheld-accessories/GROOMING_PROP_DRAW_UNITS";
import type { GroomingPropDrawDimension } from "../../../internal/handheld-accessories/GroomingPropDrawDimension";
import type { GroomingPropDrawFigures } from "../../../internal/handheld-accessories/GroomingPropDrawFigures";
import { SQUEEZE_TUBE_COLORS } from "../../../internal/handheld-accessories/SQUEEZE_TUBE_COLORS";
import { createSqueezeTubeArchetype } from "../../../internal/handheld-accessories/createSqueezeTubeArchetype";
import type { IObjectPart } from "../../../internal/object-parts/IObjectPart";
import { FITTING_DETAILS } from "../../../internal/prop-detail/FITTING_DETAILS";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** Constructs an Alltub squeeze tube with a body grip and rotating cap. */
export namespace AutoMovieArchetypeSqueezeTube {
  /**
   * Build a squeeze tube laid along `+Z` with its base end at Z zero.
   *
   * The cap ends the tube. Its control turns that part around the
   * nozzle axis through its measured travel. The dispensing frame is fixed at the tube's
   * far end.
   *
   * @param params Source and specimen measurements in metres, kilograms and degrees.
   * @param seed Optional stream for catalogue choices and tube length.
   * @returns The model declaration with grip and working contacts.
   */
  export function create(
    params: AutoMovieArchetypeSqueezeTube.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeSqueezeTube.Affordance,
    GroomingPropDrawDimension
  > {
    const { detail, ...physical } = params;
    return dressModel(
      createSqueezeTubeArchetype(physical, seed),
      detail,
      FITTING_DETAILS.squeezeTube,
    );
  }

  /* The contacts and dimensions of {@link AutoMovieArchetypeSqueezeTube}. */
  /** Optional ID, Alltub diameter choice, and otherwise drawn length and mass. */

  /** Round body `grip`, rotating `cap` control and fixed axial nozzle `face`. */
  export type Affordance = "cap" | "face" | "grip";

  /**
   * Overall Z length and tube diameter as `width`, in metres. Mass is in
   * kilograms.
   */
  export type Dimension = "mass" | "capLength" | "capDiameter" | "capTravel" | "length" | "width";

  /** What of a tube has a colour of its own. */
  export type Colored = keyof typeof SQUEEZE_TUBE_COLORS;

  /** The authored colours, as `#rrggbb`. */
  export const COLORS: Readonly<Record<Colored, string>> = SQUEEZE_TUBE_COLORS;

  /** Measured inputs for the selected specimen. */
  export interface IParams extends AutoMovieArchetypeDetail.IOptions {
    location?: IAutoMovieCompilerLocation;
    id?: string;
    mass: number;
    capLength: number;
    capDiameter: number;
    capTravel: number;
    length?: number;
    /** Diameter of a `specimen`, a tube no `model` lists, beside its `length`. */
    width?: number;
    /** How deep the filled barrel gives under measured loads; absent, it is firm. */
    squeeze?: IAutoMovieModelYieldSqueeze;
    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
    /**
     * Which tube. Absent, the seed draws one of Alltub's, or the specimen where
     * the author states its length and diameter.
     */
    model?: keyof typeof GROOMING_PROP_DRAW_MODELS.tube | "specimen";
  }

  /**
   * The names a caller may choose from, by the parameter that takes them. A `specimen`,
   * of which the author states the sizes, is not among them.
   */
  export const CHOICES = {
    model: kindsOf(GROOMING_PROP_DRAW_MODELS.tube),
  } as const;

  /** Metres for lengths, kilograms for the mass and degrees for a turn. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    GROOMING_PROP_DRAW_UNITS;

  /** Alltub's tubes by their diameter. */
  export const MODELS: Readonly<
    Record<keyof typeof GROOMING_PROP_DRAW_MODELS.tube, GroomingPropDrawFigures>
  > = GROOMING_PROP_DRAW_MODELS.tube;

  /** The lengths each of them is made in, metres. */
  export const LENGTHS: Readonly<
    Partial<Record<keyof typeof MODELS, IAutoMovieModelBand>>
  > = GROOMING_PROP_DRAW_TUBE_LENGTHS;

  /**
   * Reference cap and mass measurements for a catalogued squeeze tube when no
   * specimen is measured: 68 g mass, 15 mm cap length, 12 mm cap diameter and
   * 720 degrees cap travel. Pass them explicitly to `create`; they remain
   * required inputs, not defaults.
   */
  export const REFERENCE: Readonly<
    Pick<IParams, "mass" | "capLength" | "capDiameter" | "capTravel">
  > = {
    mass: 0.068,
    capLength: 0.015,
    capDiameter: 0.012,
    capTravel: 720,
  };

  /** Scalar measurement or symbolic expression bound to an enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** Model, sizes and mass of a filled tube. */
  export interface IPartParams {
    /** Alltub's tube, which gives the diameter; that of 25 mm when absent. A `specimen` states its own sizes. */
    readonly model?: keyof typeof GROOMING_PROP_DRAW_MODELS.tube | "specimen";

    /** Diameter of the barrel, metres. */
    readonly width?: PartMeasure;

    /** Length with the cap, metres; the middle of the model's {@link LENGTHS} when absent. */
    readonly length?: PartMeasure;

    /** Length and diameter of the cap, metres. */
    readonly capLength?: PartMeasure;
    readonly capDiameter?: PartMeasure;

    /** How far the cap turns until it is off, degrees. */
    readonly capTravel?: PartMeasure;

    /** Matter of the barrel; a plastic laminate when absent. */
    readonly matter?: IObjectPart.Matter;

    /** Measured indentation of the filled barrel. Without it the barrel is firm. */
    readonly squeeze?: IAutoMovieModelYieldSqueeze;

    /**
     * Mass of the filled tube, kilograms. Absent, the default tube has the mass of
     * {@link REFERENCE} and any other one weighs by its volume.
     */
    readonly kg?: number;
  }

  /**
   * Declare a filled tube that lies along `+Z` with its base end at the origin.
   *
   * The control `cap` turns the cap about the nozzle. `grip` is the barrel, `capGrip` the cap
   * and `face` the end of the nozzle, which stands still.
   *
   * @param params What differs from the default tube.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareSqueezeTubePart(params, { REFERENCE, MODELS, LENGTHS });
  }
}
