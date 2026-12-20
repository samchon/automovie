import type { IAutoMovieModelDeclaration, IAutoMovieCompilerLocation } from "@automovie/interface";
import type { AutoMovieModelUnit, IAutoMovieModelBand } from "@automovie/interface";

import { BALANCE_BEAM_BANDS } from "../../internal/balance-apparatus/BALANCE_BEAM_BANDS";
import { BALANCE_BEAM_UNITS } from "../../internal/balance-apparatus/BALANCE_BEAM_UNITS";
import { createBalanceBeamArchetype } from "../../internal/balance-apparatus/createBalanceBeamArchetype";

/** Constructs the balance beam archetype from its recipe. */
export namespace AutoMovieArchetypeBalanceBeam {
  /**
   * A competition balance beam with a narrow flat bearing surface, shaped sides
   * and two floor stands. The beam runs along Z with its base at floor level
   * and its top socket at the centre of the bearing surface.
   *
   * @param params Installed mass, regulation dimensions and source.
   * @param seed Selects unspecified dimensions within their tolerances.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeBalanceBeam.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeBalanceBeam.Affordance,
    AutoMovieArchetypeBalanceBeam.Dimension
  > {
    return createBalanceBeamArchetype(params, seed);
  }

  /* Companion dimensions and support for the competition balance beam. */
  /**
   * The affordance id `surface`: the beam's flat top, where a gymnast's feet
   * and hands land, an unrotated frame at its middle `height` above the floor
   * with `+Y` up. It is the top's `width` across along `X` and the beam's
   * `length` along `Z`.
   */
  export type Affordance = "surface";

  /**
   * Length along Z, top height, top width, section width and depth, and total
   * mass.
   */
  export type Dimension =
    | "length"
    | "height"
    | "width"
    | "sectionWidth"
    | "sectionDepth"
    | "mass";

  /** Fixed dimension overrides and the scene model id. */
  export interface IParams extends Partial<Record<Dimension, number>> {
    location: IAutoMovieCompilerLocation;
    mass: number;
    /** Model id, defaulting to the producer id. */
    id?: string;
  }

  /** Metres for geometry and kilograms for model mass. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = BALANCE_BEAM_UNITS;

  /** Competition tolerances. */
  export const BANDS: Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>> =
    BALANCE_BEAM_BANDS;
}
