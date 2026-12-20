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

  /** Rear `grip`, lower lateral `pinch`, centred front `screen` and rear `lens`. */
  export type Affordance = "grip" | "lens" | "pinch" | "screen";

  /** Select a measured row and optionally constrain its dimensions. */
  export interface IParams extends Partial<Record<Dimension, number>> {
    location: IAutoMovieCompilerLocation;
    /** Scene object ID, defaulting to `device`. */
    id?: string;

    model?: "iphone16" | "iphone16Plus";
  }
}
