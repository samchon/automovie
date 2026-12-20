import type { IAutoMovieModelDeclaration, IAutoMovieCompilerLocation } from "@automovie/interface";
import { createCameraArchetype } from "../../../internal/handheld-electronics/createCameraArchetype";

/**
 * Constructs a compact camera with fixed body geometry and separate viewing and
 * handling contacts.
 */
export namespace AutoMovieArchetypeCamera {
  /**
   * Build an upright compact camera with the lens facing model `+Z`.
   *
   * The grip bar and shutter sit on `-X`, and the `support` grasp faces down
   * from the far `+X` edge. The rear `screen` faces `-Z`. The lens frame is
   * at the recorded overall depth.
   *
   * @param params Source, optional scene id and catalogue selection.
   * @param seed Draw a complete row when the selection is open.
   * @returns An upright device declaration.
   */
  export function create(
    params: AutoMovieArchetypeCamera.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeCamera.Affordance,
    AutoMovieArchetypeCamera.Dimension
  > {
    return createCameraArchetype(params, seed);
  }

  /* The parameters and affordance identifiers of {@link AutoMovieArchetypeCamera}. */
  /** Recorded Ricoh GR III (`grIII`) and Fujifilm X100VI (`x100vi`) bodies. */
  export type Model = "grIII" | "x100vi";

  /**
   * Catalogue body width, height and lens-free thickness and overall depth in metres and mass in
   * kilograms.
   */
  export type Dimension = "height" | "mass" | "thickness" | "width" | "depth";

  /**
   * The affordance ids. The camera stands upright with the lens toward `+Z` and
   * the grip bar on `-X`, the photographer's right:
   *
   * - `grip`: the round grip bar at the body's `-X` end, a handle the right hand
   *   holds in a power grip across the body's `thickness`, the body's full
   *   `height` long. Its frame sits halfway up with `+X` up the bar and `+Y`
   *   out along `-X`; the grasp exists at one turn only.
   * - `support`: the lower outer edge at the `+X` end, where the left thumb and
   *   index finger brace the body from below in a precision grip across its
   *   `height`. Its frame has `+Y` down and `+X` along `+Z`.
   * - `lens`: the lens's front, at the recorded overall depth, a working
   *   surface whose `+Y` points out along `+Z`.
   * - `screen`: the rear screen on the `-Z` face, a surface whose `+Y` points out
   *   along `-Z`, 60% of the `width` across and 80% of the `height` tall, read
   *   with its `+X` toward `-X`.
   * - `button`: the shutter button on top of the grip bar, an unrotated button
   *   the right index finger presses.
   */
  export type Affordance = "button" | "grip" | "lens" | "screen" | "support";

  /** Optional scene ID and a whole compact-camera catalogue entry. */
  export interface IParams {
    location: IAutoMovieCompilerLocation;
    /** Scene object ID, defaulting to `device`. */
    id?: string;

    /**
     * Selects the paired body dimensions and mass.
     */
    model?: Model;
  }
}
