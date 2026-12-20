import type { IAutoMovieModelDeclaration, IAutoMovieCompilerLocation } from "@automovie/interface";
import { createRemoteArchetype } from "../../../internal/handheld-electronics/createRemoteArchetype";
import type { AutoMovieArchetypeDevice } from "./AutoMovieArchetypeDevice";

/** Constructs an upright remote with two grasp frames and a front thumb contact. */
export namespace AutoMovieArchetypeRemote {
  /**
   * Build the remote upright on its bottom edge, facing model `+Z`.
   *
   * The button lies at 75 percent of the case height and has no stated travel.
   *
   * @param params Source, optional scene id and catalogue selection.
   * @param seed Draw a complete row when the selection is open.
   * @returns An upright device declaration.
   */
  export function create(
    params: AutoMovieArchetypeRemote.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeRemote.Affordance,
    AutoMovieArchetypeDevice.Dimension
  > {
    return createRemoteArchetype(params, seed);
  }

  /* The parameters and affordance identifiers of {@link AutoMovieArchetypeRemote}. */
  /**
   * Height, width and case thickness in metres and whole remote mass in
   * kilograms.
   */
  export type Dimension = "height" | "mass" | "thickness" | "width";

  /** Rear `grip`, lower lateral `pinch` and the front `button` frame. */
  export type Affordance = "button" | "grip" | "pinch";

  /** Select a measured row and optionally constrain its dimensions. */
  export interface IParams extends Partial<Record<Dimension, number>> {
    location: IAutoMovieCompilerLocation;
    /** Scene object ID, defaulting to `device`. */
    id?: string;

    model?: "siri";
  }
}
