import type { IAutoMovieModelDeclaration, IAutoMovieCompilerLocation } from "@automovie/interface";
import { createTabletArchetype } from "../../../internal/handheld-electronics/createTabletArchetype";
import type { AutoMovieArchetypeDevice } from "./AutoMovieArchetypeDevice";

/**
 * Constructs an upright iPad-sized case with a front screen and full-height
 * rear grasp.
 */
export namespace AutoMovieArchetypeTablet {
  /**
   * Build the tablet resting on its bottom edge with `screen` facing model
   * `+Z`.
   *
   * Both catalogue configurations use a 179.5 by 248.6 by 7 millimetre body.
   * The rear grip is centred through the thickness and spans the full height.
   *
   * @param params Source, optional scene id and catalogue selection.
   * @param seed Draw a complete row when the selection is open.
   * @returns An upright device declaration.
   */
  export function create(
    params: AutoMovieArchetypeTablet.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeTablet.Affordance,
    AutoMovieArchetypeDevice.Dimension
  > {
    return createTabletArchetype(params, seed);
  }

  /* The parameters and affordance identifiers of {@link AutoMovieArchetypeTablet}. */
  /**
   * The 10th-generation iPad's configurations, both 179.5 by 248.6 by 7 mm:
   *
   * - `wifi`: the Wi-Fi model, 477 g; the default.
   * - `cellular`: the Wi-Fi + Cellular model, 481 g.
   */
  export type Model = "wifi" | "cellular";

  /**
   * Catalogue case width, height and thickness in metres, and configuration
   * mass in kilograms.
   */
  export type Dimension = "height" | "mass" | "thickness" | "width";

  /**
   * Centred full-height rear `grip` and the front `screen` covering the case
   * face.
   */
  export type Affordance = "grip" | "screen";

  /** Optional scene ID and Wi-Fi or cellular configuration. */
  export interface IParams {
    location: IAutoMovieCompilerLocation;
    /** Scene object ID, defaulting to `device`. */
    id?: string;

    /** Selects the dimension and mass record. */
    model?: Model;
  }
}
