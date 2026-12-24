import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { createBowlingPin } from "../../../internal/ball-equipment/createBowlingPin";

/** Public ten-pin bowling-pin producer. */
export namespace AutoMovieArchetypeBowlingPin {
  /**
   * A ten-pin bowling pin standing at its own base origin, so ten independent
   * instances can move after a hit.
   *
   * Its sizes are the USBC pin's unless the author states a pin of their own.
   *
   * @param params The sizes, the colours and the pin's id, distinct across the
   *   rack.
   * @param seed Supply a seed for any unfixed choices or measurements.
   * @returns The model declaration.
   */
  export function create(
    params: ICreateParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<Affordance, Dimension> {
    return createBowlingPin(params, seed);
  }

  /**
   * The affordance ids:
   *
   * - `rest`: the socket at the model's origin where the pin stands.
   * - `belly`: the socket on its axis at its widest section, 4.5 in above the
   *   base of the USBC pin.
   */
  export type Affordance = "rest" | "belly";

  /**
   * Every measurement of the pin, metres and kilograms:
   *
   * - `height`: from the floor to the top.
   * - `baseDiameter`: across the end it stands on.
   * - `bellyDiameter`, `bellyHeight`: across its widest section and how high that
   *   lies.
   * - `neckDiameter`, `neckHeight`: across its narrowest section and how high that
   *   lies.
   * - `headDiameter`: across the round top.
   * - `mass`: the whole pin's weight, 3 lb 6 oz to 3 lb 10 oz for the USBC pin.
   */
  export type Dimension =
    | "height"
    | "baseDiameter"
    | "bellyDiameter"
    | "bellyHeight"
    | "neckDiameter"
    | "neckHeight"
    | "headDiameter"
    | "mass";

  /** The `params` argument of `create`. */
  export interface ICreateParams extends Partial<Record<Dimension, number>> {
    location?: IAutoMovieCompilerLocation;
    /**
     * Whose sizes the pin has: the USBC ten-pin's, or a `specimen` whose author
     * states every one of them. The profile keeps its curves between them.
     *
     * @default "published"
     */
    sizes?: "published" | "specimen";
    /** The pin's colour; white when absent. */
    color?: string;
    /** The colour of the two neck bands; red when absent. */
    bandColor?: string;
    /**
     * Scene object ID, distinct across the rack; the archetype's name when
     * absent.
     */
    id?: string;
  }
}
