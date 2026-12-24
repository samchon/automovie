import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { PHONE_BUILD } from "../../../internal/handheld-electronics/PHONE_BUILD";
import { createPhoneArchetype } from "../../../internal/handheld-electronics/createPhoneArchetype";
import type { AutoMovieArchetypeDevice } from "./AutoMovieArchetypeDevice";
import { PHONE_COLORS } from "../../../internal/handheld-electronics/PHONE_COLORS";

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
    AutoMovieArchetypeDevice.Dimension
  > {
    return createPhoneArchetype(params, seed);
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

  /** A maker's phone or one of the author's own sizes. */
  export type IParams = IPublishedParams | ISpecimenParams;

  /** Select a measured row and optionally constrain its dimensions. */
  export interface IPublishedParams
    extends ICommonParams, Partial<Record<Dimension, number>> {
    sizes?: "published";
    model?: "iphone16" | "iphone16Plus";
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
     * The rear lens: its height, the `diameter` of its opening of the width and
     * its `glass` of that opening.
     */
    lens: { y: number; diameter: number; glass: number };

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
    sideButton: AutoMovieArchetypeDevice.IEdgeKey;

    /** The selfie grip: its middle from the case's, of the width, its height and its length. */
    selfie: { x: number; y: number; length: number };

    /** How a hand holds it. */
    hold: AutoMovieArchetypeDevice.IHold;
  }

  /** The authored build. */
  export const BUILD: Readonly<IBuild> = PHONE_BUILD;

  /** What has a colour of its own. */
  export type Colored = "frame" | "glass" | "back" | "key" | "lens" | "display" | "earpiece" | "microphone";

  /** The authored colours of a phone whose author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = PHONE_COLORS;
}
