import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { KAYAK_PADDLE_BANDS } from "../../../internal/watercraft-geometry/KAYAK_PADDLE_BANDS";
import { KAYAK_PADDLE_UNITS } from "../../../internal/watercraft-geometry/KAYAK_PADDLE_UNITS";
import { createKayakPaddleArchetype } from "../../../internal/watercraft-geometry/createKayakPaddleArchetype";

/** Constructs the kayak paddle archetype from its recipe. */
export namespace AutoMovieArchetypeKayakPaddle {
  /**
   * Build a straight kayak paddle with two non-feathered blades.
   *
   * Local `+X` points toward `leftTip`. Both hand grips sit on the shaft, half
   * the author's `gripSpacing` either side of its origin. `leftTip` and
   * `rightTip` move with the chosen overall length.
   *
   * @param params The hands' spacing, an optional scene ID and values admitted by
   *   {@link BANDS}. Overall length ranges from 2.2 to 2.6 m. Blade size and
   *   mass are fixed.
   * @param seed Required to draw an omitted length within its band.
   * @returns The model declaration with its authored contacts.
   */
  export function create(
    params: AutoMovieArchetypeKayakPaddle.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeKayakPaddle.Affordance,
    AutoMovieArchetypeKayakPaddle.Dimension
  > {
    return createKayakPaddleArchetype(params, seed);
  }

  /**
   * The affordance ids. The paddle lies along `X`, its shaft's middle at the
   * origin and its left blade toward `+X`:
   *
   * - `leftGrip`, `rightGrip`: the hands' places on the shaft, toward `+X` and
   *   `-X` with `gripSpacing` between their middles, each a 0.15 m handle held in a power grip round the 29 mm shaft,
   *   its `+Y` up and its `+X` toward the middle; any turn about it is the same
   *   grasp.
   * - `leftTip`, `rightTip`: each blade's outer end at half the paddle's `length`
   *   from the middle, a surface whose `+Y` points away from the shaft along
   *   the paddle, two thirds of the `bladeWidth` across, where the blade enters
   *   the water first.
   */
  export type Affordance = "leftGrip" | "rightGrip" | "leftTip" | "rightTip";
  /**
   * Overall length, blade dimensions and the distance between the hands in
   * metres, mass in kilograms.
   */
  export type Dimension =
    | "length"
    | "bladeLength"
    | "bladeWidth"
    | "gripSpacing"
    | "mass";
  /** The hands' spacing, with an optional scene ID and values within the bands. */
  export interface IParams extends Partial<
    Record<Exclude<Dimension, "gripSpacing">, number>
  > {
    readonly location: IAutoMovieCompilerLocation;
    /** Between the middles of the paddler's two hands, metres. */
    readonly gripSpacing: number;
    /** Scene subject ID. Defaults to `kayakPaddle`. */
    id?: string;
  }
  /** Each dimension's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    KAYAK_PADDLE_UNITS;
  /** Adjustable straight-shaft length and fixed reference blade size and mass. */
  export const BANDS: Readonly<
    Record<Exclude<Dimension, "gripSpacing">, IAutoMovieModelBand>
  > = KAYAK_PADDLE_BANDS;
}
