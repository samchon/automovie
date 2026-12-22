import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { createWindInstrumentArchetype } from "../../internal/wind-instrument/createWindInstrumentArchetype";
import { WIND_UNITS } from "../../internal/wind-instrument/WIND_UNITS";

/** Declares the wind instruments a player blows and fingers. */
export namespace AutoMovieArchetypeWindInstrument {
  /**
   * Declare a flute, saxophone or trumpet resting on height zero.
   *
   * @param params Source location, optional scene ID, the kind and every
   *   dimension of that kind.
   * @param seed Compiler seed; no dimension is sampled.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<Affordance, Dimension> {
    return createWindInstrumentArchetype(params, seed);
  }

  /** The kind of instrument. */
  export type Kind = "flute" | "saxophone" | "trumpet";

  /**
   * - Flute: `embouchure`, and `leftKeyRow` and `rightKeyRow` over the three
   *   keys of each hand.
   * - Saxophone: `mouthpiece`, `neckStrapRing`, `leftKeys` and `rightKeys` over
   *   the three keys of each hand, `bell`.
   * - Trumpet: `mouthpiece`, `leftGrip` round the valves, `rightGrip` over their
   *   buttons, and the `valve1` to `valve3` sliders.
   */
  export type Affordance =
    | "embouchure"
    | "leftKeyRow"
    | "rightKeyRow"
    | "mouthpiece"
    | "neckStrapRing"
    | "leftKeys"
    | "rightKeys"
    | "bell"
    | "leftGrip"
    | "rightGrip"
    | "valve1"
    | "valve2"
    | "valve3";

  /** Sizes and valve travel in metres and the mass in kilograms. */
  export type Dimension =
    | "length"
    | "diameter"
    | "keyDiameter"
    | "bodyLength"
    | "bodyDiameter"
    | "neckDiameter"
    | "neckLength"
    | "bellDiameter"
    | "bellLength"
    | "tubeDiameter"
    | "valveDiameter"
    | "valveHeight"
    | "valveSpacing"
    | "valveTravel"
    | "mass";

  /** Source location, optional scene ID, the kind and its dimensions. */
  export interface IParams extends Partial<Record<Dimension, number>> {
    location: IAutoMovieCompilerLocation;
    id?: string;
    kind: Kind;
  }

  /** Units of every dimension. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    WIND_UNITS;

  /** No dimension is sampled; every one is authored. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>
  > = { flute: {}, saxophone: {}, trumpet: {} };

  /** One authored size of each kind, in metres and kilograms; not measured. */
  export const REFERENCE = {
    flute: { length: 0.66, diameter: 0.019, keyDiameter: 0.017, mass: 0.4 },
    saxophone: {
      bodyLength: 0.55,
      bodyDiameter: 0.09,
      neckDiameter: 0.025,
      neckLength: 0.15,
      bellDiameter: 0.12,
      bellLength: 0.25,
      keyDiameter: 0.03,
      mass: 2.5,
    },
    trumpet: {
      length: 0.48,
      tubeDiameter: 0.012,
      bellDiameter: 0.123,
      bellLength: 0.2,
      valveDiameter: 0.02,
      valveHeight: 0.09,
      valveSpacing: 0.027,
      valveTravel: 0.017,
      mass: 1.1,
    },
  } as const satisfies Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, number>>>>
  >;
}
