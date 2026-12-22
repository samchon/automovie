import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { HEADPHONES_UNITS } from "../../../internal/headphones/HEADPHONES_UNITS";
import { createHeadphonesArchetype } from "../../../internal/headphones/createHeadphonesArchetype";

/** Declares over-ear and on-ear headphones with a sliding band. */
export namespace AutoMovieArchetypeHeadphones {
  /**
   * Declare headphones standing on their cups, the band above them and the left
   * cup toward `+X`.
   *
   * @param params The required kind, source location, optional scene ID and the
   *   authored dimensions.
   * @param seed Optional seed recorded with the draw.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeHeadphones.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeHeadphones.Affordance,
    AutoMovieArchetypeHeadphones.Dimension
  > {
    return createHeadphonesArchetype(params, seed);
  }

  /** Circumaural cups with ring cushions, or supra-aural flat pads. */
  export type Kind = "overEar" | "onEar";

  /**
   * Places and controls:
   *
   * - `headWear`: the inside of the band's top, facing down onto a crown.
   * - `neckWear`: the middle between the cups, rested at a collar.
   * - `leftCup`, `rightCup`: the hand grips round the cups.
   * - `headband`: the carry grip at the top.
   * - `leftEarSeat`, `rightEarSeat`: the face of each pad, facing inward.
   * - `headbandStretch` and `headbandStretchRight`: the sides sliding out
   *   together; `cupSwivel` and `cupSwivelRight`: the cups turning flat.
   */
  export type Affordance =
    | "headWear"
    | "neckWear"
    | "leftCup"
    | "rightCup"
    | "headband"
    | "leftEarSeat"
    | "rightEarSeat"
    | "headbandStretch"
    | "headbandStretchRight"
    | "cupSwivel"
    | "cupSwivelRight";

  /**
   * Band span `width`, `cupDiameter`, `cupDepth`, `bandHeight`,
   * `bandThickness` (radius) and `stretch` of each side in metres, `swivel` in
   * degrees and `mass` in kilograms.
   */
  export type Dimension =
    | "width"
    | "cupDiameter"
    | "cupDepth"
    | "bandHeight"
    | "bandThickness"
    | "stretch"
    | "swivel"
    | "mass";

  /** Kind, source location, optional scene ID and the authored dimensions. */
  export interface IParams extends Record<Dimension, number> {
    /** Selects the form of the pads. */
    kind: Kind;

    /** Source position of the authored model declaration. */
    location: IAutoMovieCompilerLocation;

    /** Scene object ID, defaulting to `headphones`. */
    id?: string;
  }

  /** Every measurement's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    HEADPHONES_UNITS;

  /** No kind has a measured range; every value is authored. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>
  > = { overEar: {}, onEar: {} };

  /**
   * One authored layout for display and for callers without a measured pair.
   * No product was measured for it.
   */
  export const REFERENCE: Readonly<Record<Dimension, number>> = {
    width: 0.18,
    cupDiameter: 0.09,
    cupDepth: 0.035,
    bandHeight: 0.1,
    bandThickness: 0.006,
    stretch: 0.02,
    swivel: 90,
    mass: 0.25,
  };
}
