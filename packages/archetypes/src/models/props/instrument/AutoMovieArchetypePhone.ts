import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { kindsOf } from "../../../internal/authored-measures/kindsOf";
import { dressModel } from "../../../internal/detail-forms/dressModel";
import { declarePhonePart } from "../../../internal/device-forms/declarePhonePart";
import { HANDHELD_DEVICE_UNITS } from "../../../internal/handheld-electronics/HANDHELD_DEVICE_UNITS";
import { PHONE_BUILD } from "../../../internal/handheld-electronics/PHONE_BUILD";
import { PHONE_COLORS } from "../../../internal/handheld-electronics/PHONE_COLORS";
import { PHONE_MODELS } from "../../../internal/handheld-electronics/PHONE_MODELS";
import { createPhoneArchetype } from "../../../internal/handheld-electronics/createPhoneArchetype";
import { FITTING_DETAILS } from "../../../internal/prop-detail/FITTING_DETAILS";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/**
 * Constructs an upright smartphone of a metal frame between two glass plates,
 * with a wake key that presses into its edge.
 */
export namespace AutoMovieArchetypePhone {
  /**
   * Build the phone upright on its bottom edge, facing model `+Z`.
   *
   * @param params Source, optional scene id, a catalogue selection or the
   *   author's own sizes, and the build.
   * @param seed Draw a complete row when the selection is open.
   * @returns An upright device declaration.
   */
  export function create(
    params: AutoMovieArchetypePhone.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypePhone.Affordance,
    AutoMovieArchetypePhone.Dimension
  > {
    const { detail, ...physical } = params;
    return dressModel(
      createPhoneArchetype(physical, seed),
      detail,
      FITTING_DETAILS.phone,
    );
  }

  /** Scalar measurement or symbolic expression bound to an enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** Model, own sizes and mass of a phone; the model gives the sizes its author leaves out. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "mass">, PartMeasure>>> {
    /** The maker's phone; the iPhone 16 when absent. */
    readonly model?: Model;

    /** Mass, kilograms. Absent, an unchanged model has its maker's mass and any other phone weighs by its size. */
    readonly kg?: number;
  }

  /**
   * Declare a phone standing upright on the origin, its display toward `+Z`.
   *
   * It carries every place of {@link Affordance}. The wake key stands over the right edge by
   * its own stroke, which the maker's width leaves out, and `sideButton` presses it flush.
   *
   * @param params What differs from the maker's phone.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declarePhonePart(params, MODELS, BUILD);
  }

  /* The parameters and affordance identifiers of {@link AutoMovieArchetypePhone}. */
  /** Upright case height, width and thickness in metres and mass in kilograms. */
  export type Dimension = "height" | "mass" | "thickness" | "width";

  /**
   * The affordance ids of the upright case, their places and sizes set by
   * {@link IBuild}:
   *
   * - `grip`: the power grip on the back over the lower part.
   * - `pinch`: the lateral pinch across the case near the bottom.
   * - `face`: the centred front display.
   * - `lens`: the rear lens high on the back.
   * - `earpiece`: the front receiver near the top.
   * - `microphone`: the bottom edge microphone facing down and forward.
   * - `sideButton`: the wake key in the right edge, flush with the case and
   *   pressed inward along `-X`.
   * - `sideButtonPush`: that key's face, facing `+X` and moving with it.
   * - `topEdge`: the top edge, pinched across the case thickness.
   * - `selfiePinch`: the extended lower right-hand grip across the case.
   */
  export type Affordance =
    | "earpiece"
    | "grip"
    | "lens"
    | "microphone"
    | "pinch"
    | "face"
    | "selfiePinch"
    | "sideButton"
    | "sideButtonPush"
    | "topEdge";

  /** Apple's iPhone 16 and iPhone 16 Plus. */
  export type Model = keyof typeof PHONE_MODELS;

  /** A maker's phone or one of the author's own sizes. */
  export type IParams = AutoMovieArchetypeDetail.IOptions & (IPublishedParams | ISpecimenParams);

  /** Select a measured row and optionally constrain its dimensions. */
  export interface IPublishedParams
    extends ICommonParams, Partial<Record<Dimension, number>> {
    sizes?: "published";
    model?: Model;
  }

  /** A phone of the author's own sizes. */
  export interface ISpecimenParams
    extends ICommonParams, Record<Dimension, number> {
    sizes: "specimen";
  }

  /** What every phone takes. */
  export interface ICommonParams {
    location?: IAutoMovieCompilerLocation;
    /** Scene object ID, defaulting to `device`. */
    id?: string;

    /** How it is made; what is absent is as in {@link BUILD}. */
    build?: Partial<IBuild>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** How a phone is made. Heights are measured up from its bottom edge. */
  export interface IBuild {
    /** Each glass plate, of the thickness. */
    glass: number;

    /** Radius of the case's corners, of the width. */
    corner: number;

    /** The lit part of the front, of the width and the height. */
    display: { width: number; height: number };

    /**
     * The rear lens: how far its middle stands toward `+X` from the case's, of the
     * width, 0 when absent, its height, the `diameter` of its opening of the width and
     * its `glass` of that opening.
     */
    lens: { x?: number; y: number; diameter: number; glass: number };

    /**
     * The receiver: its middle's height, its width and height of the case's and
     * the radius of its corners of its own height, below a half.
     */
    earpiece: { y: number; width: number; height: number; corner: number };

    /**
     * The microphone's opening, of the width and of the thickness, and the radius
     * of its corners of its own depth, below a half.
     */
    microphone: { width: number; depth: number; corner: number };

    /** The wake key. */
    sideButton: IEdgeKey;

    /** The selfie grip: its middle from the case's, of the width, its height and its length. */
    selfie: { x: number; y: number; length: number };

    /** How a hand holds it. */
    hold: IHold;
  }

  /**
   * A key in an edge of an upright case, flush with it. `at` is its middle along
   * the edge: a share of the height on a side edge, and of the width from the
   * middle toward `+X` on the top. Its `length` along the edge is a share of the
   * same measure; its `breadth` across the case, its `depth` into it and its
   * `travel` are shares of the thickness.
   *
   * The `plate` that holds it is so many key lengths long and the `opening` in
   * that plate so many times the key's size. The `room` behind the key is so
   * many strokes deep, at least one.
   */
  export interface IEdgeKey {
    at: number;
    length: number;
    breadth: number;
    depth: number;
    travel: number;
    plate: number;
    opening: number;
    room: number;
  }

  /**
   * How a hand holds an upright case: the middle `y` and the `length` of the grip
   * on its back, of the height, and the height of the lateral `pinch` above the
   * bottom edge in metres.
   */
  export interface IHold {
    y: number;
    length: number;
    pinch: number;
  }

  /** The build where the author states none; its sizes are estimates. */
  export const BUILD: Readonly<IBuild> = PHONE_BUILD;

  /** What has a colour of its own. */
  export type Colored = "frame" | "glass" | "back" | "key" | "lens" | "display" | "earpiece" | "microphone";

  /** The authored colours of a phone whose author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = PHONE_COLORS;

  /** Units of every dimension. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = HANDHELD_DEVICE_UNITS;

  /** Each model's sizes and mass as its maker states them, taken whole. */
  export const MODELS: Readonly<
    Record<Model, Readonly<Partial<Record<Dimension, number>>>>
  > = PHONE_MODELS;

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = { model: kindsOf<Model>(MODELS) } as const;
}
