import type { IAutoMovieModelDeclaration, IAutoMovieCompilerLocation } from "@automovie/interface";
import { createPhoneArchetype } from "../../../internal/handheld-electronics/createPhoneArchetype";
import type { AutoMovieArchetypeDevice } from "./AutoMovieArchetypeDevice";

/**
 * Constructs an upright smartphone case with front screen and rear lens
 * contacts.
 */
export namespace AutoMovieArchetypePhone {
  /**
   * Build the phone upright on its bottom edge, facing model `+Z`.
   *
   * The front `screen` frame covers 94 percent of each case-face dimension. The
   * rear `lens` frame lies at 90 percent of the model height.
   *
   * @param params Source, optional scene id and catalogue selection.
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
   * The affordance ids of the upright case:
   *
   * - `grip`: the power grip on the back over the lower 60 percent.
   * - `pinch`: the lateral pinch across the case near the bottom.
   * - `screen`: the centred front display.
   * - `lens`: the rear lens high on the back.
   * - `earpiece`: the front receiver at 92 percent of the height.
   * - `microphone`: the bottom edge microphone facing down and forward.
   * - `sideButton`: the right lateral wake button at 68 percent of the height,
   *   flush with the case, with a travel and no part of its own, pressed
   *   inward along `-X`.
   * - `sideButtonPad`: that button's face, facing `+X` and moving with it.
   * - `topEdge`: the top edge, pinched across the case thickness.
   * - `selfiePinch`: the extended lower right-hand grip across the case.
   */
  export type Affordance =
    | "earpiece"
    | "grip"
    | "lens"
    | "microphone"
    | "pinch"
    | "screen"
    | "selfiePinch"
    | "sideButton"
    | "sideButtonPad"
    | "topEdge";

  /** Select a measured row and optionally constrain its dimensions. */
  export interface IParams extends Partial<Record<Dimension, number>> {
    location: IAutoMovieCompilerLocation;
    /** Scene object ID, defaulting to `device`. */
    id?: string;

    model?: "iphone16" | "iphone16Plus";
  }
}
