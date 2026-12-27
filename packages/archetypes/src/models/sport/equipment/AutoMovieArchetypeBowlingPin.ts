import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import type { PartMeasure } from "../../../internal/animal-parts/PartMeasure";
import { BOWLING_PIN_COLORS } from "../../../internal/ball-equipment/BOWLING_PIN_COLORS";
import { createBowlingPin } from "../../../internal/ball-equipment/createBowlingPin";
import { declareBowlingPinPart } from "../../../internal/sport-parts/declareBowlingPinPart";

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

  /** What has a color of its own: the `body` and the two `bands` round the neck. */
  export type Colored = "body" | "bands";

  /** The colors of a pin whose author states none; both are authored. */
  export const COLORS: Readonly<Record<Colored, string>> = BOWLING_PIN_COLORS;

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
    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
    /**
     * Scene object ID, distinct across the rack; the archetype's name when
     * absent.
     */
    id?: string;
  }

  /** A pin that is one part: its sizes in metres and its mass in kilograms. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "mass">, PartMeasure>>> {
    readonly massKg?: PartMeasure;
    readonly material?: string;

    /** Surface of the pin in high detail; the turned one when absent. */
    readonly drawing?: IAutoMoviePartLeaf["drawing"];
  }

  /**
   * Declare a ten-pin as one part that stands on its `base`.
   *
   * `rest` is the end it stands on, `+Y` down out of it, and `grip` its widest section, taken
   * from `-Z`.
   *
   * @param params The sizes; those of the USBC pin when absent.
   */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareBowlingPinPart(params);
  }
}
