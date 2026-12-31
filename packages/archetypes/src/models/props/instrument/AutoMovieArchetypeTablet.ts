import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { kindsOf } from "../../../internal/authored-measures/kindsOf";
import { dressModel } from "../../../internal/detail-forms/dressModel";
import { declareTabletPart } from "../../../internal/device-forms/declareTabletPart";
import { HANDHELD_DEVICE_UNITS } from "../../../internal/handheld-electronics/HANDHELD_DEVICE_UNITS";
import { TABLET_BUILD } from "../../../internal/handheld-electronics/TABLET_BUILD";
import { TABLET_COLORS } from "../../../internal/handheld-electronics/TABLET_COLORS";
import { TABLET_MODELS } from "../../../internal/handheld-electronics/TABLET_MODELS";
import { createTabletArchetype } from "../../../internal/handheld-electronics/createTabletArchetype";
import { FITTING_DETAILS } from "../../../internal/prop-detail/FITTING_DETAILS";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";
import type { AutoMovieArchetypePhone } from "./AutoMovieArchetypePhone";

/**
 * Constructs an upright tablet with a bezelled front screen, a power key in its
 * top edge and a full-height rear grasp.
 */
export namespace AutoMovieArchetypeTablet {
  /**
   * Build the tablet resting on its bottom edge with `face` facing model
   * `+Z`.
   *
   * Both catalogue configurations use a 179.5 by 248.6 by 7 millimetre body.
   * The rear grip is centred through the thickness and spans the full height.
   *
   * @param params Source, optional scene id, a catalogue selection or the
   *   author's own sizes, and the build.
   * @param seed Draw a complete row when the selection is open.
   * @returns An upright device declaration.
   */
  export function create(
    params: AutoMovieArchetypeTablet.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeTablet.Affordance,
    AutoMovieArchetypeTablet.Dimension
  > {
    const { detail, ...physical } = params;
    return dressModel(
      createTabletArchetype(physical, seed),
      detail,
      FITTING_DETAILS.tablet,
    );
  }

  /**
   * An upright tablet as a composable part, at the sizes and the mass of a catalogue model
   * where the author states no other.
   *
   * The power key is the control `topButton`. It stands out by its stroke and goes down flush.
   * A tablet of the author's own sizes weighs by its matter unless `kg` states its mass.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareTabletPart(params, MODELS, { ...BUILD, ...params.build });
  }

  /** A number or an expression over the enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** What differs from a catalogue model and from {@link BUILD}. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "mass">, PartMeasure>>> {
    /** The catalogue model; `wifi` when absent. */
    readonly model?: Model;
    readonly build?: Readonly<Partial<IBuild>>;

    /** Mass of the whole tablet, kilograms. */
    readonly kg?: number;
  }

  /* The parameters and affordance identifiers of {@link AutoMovieArchetypeTablet}. */
  /**
   * The 10th-generation iPad's configurations, both 179.5 by 248.6 by 7 mm:
   *
   * - `wifi`: the Wi-Fi model, 477 g.
   * - `cellular`: the Wi-Fi + Cellular model, 481 g.
   */
  export type Model = keyof typeof TABLET_MODELS;

  /**
   * Catalogue case width, height and thickness in metres, and configuration
   * mass in kilograms.
   */
  export type Dimension = "height" | "mass" | "thickness" | "width";

  /**
   * - `grip`: the centred full-height power grip on the back.
   * - `face`: the display on the front, inside its bezel.
   * - `lens`: the camera on the back.
   * - `topButton`: the power key in the top edge, pressed down along `-Y`.
   * - `topButtonPush`: that key's face, moving with it.
   */
  export type Affordance =
    | "grip"
    | "lens"
    | "face"
    | "topButton"
    | "topButtonPush";

  /** A maker's tablet or one of the author's own sizes. */
  export type IParams = AutoMovieArchetypeDetail.IOptions & (IPublishedParams | ISpecimenParams);

  /** Optional scene ID and Wi-Fi or cellular configuration. */
  export interface IPublishedParams extends ICommonParams {
    sizes?: "published";

    /** Selects the dimension and mass record. */
    model?: Model;
  }

  /** A tablet of the author's own sizes. */
  export interface ISpecimenParams
    extends ICommonParams, Record<Dimension, number> {
    sizes: "specimen";
  }

  /** What every tablet takes. */
  export interface ICommonParams {
    location?: IAutoMovieCompilerLocation;
    /** Scene object ID, defaulting to `device`. */
    id?: string;

    /** How it is made; what is absent is as in {@link BUILD}. */
    build?: Partial<IBuild>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** How a tablet is made. */
  export interface IBuild {
    /** The glass plate, of the thickness. */
    glass: number;

    /** Radius of the case's corners, of the width. */
    corner: number;

    /**
     * The lit part of the front, of the width and the height, and the radius of
     * its corners of the width.
     */
    display: { width: number; height: number; corner: number };

    /**
     * The rear lens: its `x` from the middle toward `+X` of the width, its height
     * and its diameter of the width.
     */
    lens: { x: number; y: number; diameter: number };

    /** The power key; its `at` runs from the middle toward `+X`. */
    topButton: AutoMovieArchetypePhone.IEdgeKey;
  }

  /** The build where the author states none; its sizes are estimates. */
  export const BUILD: Readonly<IBuild> = TABLET_BUILD;

  /** What has a colour of its own. */
  export type Colored = "shell" | "glass" | "key" | "lens" | "display";

  /** The authored colours of a tablet whose author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = TABLET_COLORS;

  /** Units of every dimension. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = HANDHELD_DEVICE_UNITS;

  /** Each model's sizes and mass as its maker states them, taken whole. */
  export const MODELS: Readonly<
    Record<Model, Readonly<Partial<Record<Dimension, number>>>>
  > = TABLET_MODELS;

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = { model: kindsOf<Model>(MODELS) } as const;
}
