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
   * - `neckWear`: the middle between the arms, where the band rests behind a neck
   *   that runs along `+Z`.
   * - `leftCup`, `rightCup`: the hand grips across the cups' outer faces.
   * - `headband`: the carry grip at the top.
   * - `leftEarSeat`, `rightEarSeat`: the face of each pad, facing inward.
   * - `headbandStretch`: the band sliding up out of its arms. On a band with a
   *   `spread` the left arm slides down out of it, and the right one follows as
   *   `headbandStretchRight`.
   * - `cupSwivel`: the left cup turning flat, its pad away from the chin, which
   *   the right cup follows as `cupSwivelRight`.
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
   * In metres: `width` is the room between the two ear pads as worn, `bandHeight`
   * the rise from the top of the cups to the band's middle line, `bandThickness`
   * the band's radius and `stretch` how far the band slides up. `cupDepth` does
   * not count the pad. `swivel` is in degrees and `mass` in kilograms.
   */
  export type AuthoredDimension =
    | "width"
    | "cupDiameter"
    | "cupDepth"
    | "bandHeight"
    | "bandThickness"
    | "stretch"
    | "swivel"
    | "mass";

  /**
   * What the author measures, and two sizes that follow by authored shares where
   * they are left out, metres: an ear pad's thickness (`padThickness`) and the
   * radius of the padding round the band's top (`crownPad`).
   */
  export type Dimension = AuthoredDimension | "padThickness" | "crownPad";

  /** Kind, source location, optional scene ID and the authored dimensions. */
  export interface IParams extends Record<AuthoredDimension, number> {
    /** Selects the form of the pads. */
    kind: Kind;

    /** Source position of the authored model declaration. */
    location?: IAutoMovieCompilerLocation;

    /** Scene object ID, defaulting to `headphones`. */
    id?: string;
    /** An ear pad's thickness; a quarter of `cupDiameter` when left out. */
    padThickness?: number;
    /** Radius of the band's padding; 1.5 of `bandThickness` when left out. */
    crownPad?: number;

    /**
     * How far each cup goes outward at the most, metres. The channel `spread` then
     * widens the band from 0 to 1; stiff when absent.
     */
    spread?: number;
  }

  /** Every measurement's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    HEADPHONES_UNITS;

  /** No kind has a measured range; every value is authored. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>
  > = { overEar: {}, onEar: {} };

  /**
   * One authored layout of each kind, for display and for callers without a
   * measured pair. No product was measured for it.
   */
  export const REFERENCE: Readonly<
    Record<Kind, Readonly<Record<AuthoredDimension, number>>>
  > = {
    overEar: {
      width: 0.15,
      cupDiameter: 0.09,
      cupDepth: 0.03,
      bandHeight: 0.105,
      bandThickness: 0.005,
      stretch: 0.015,
      swivel: 90,
      mass: 0.27,
    },
    onEar: {
      width: 0.15,
      cupDiameter: 0.066,
      cupDepth: 0.024,
      bandHeight: 0.115,
      bandThickness: 0.004,
      stretch: 0.015,
      swivel: 90,
      mass: 0.19,
    },
  };
}
