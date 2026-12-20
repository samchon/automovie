import type { IAutoMovieModelDeclaration, IAutoMovieCompilerLocation } from "@automovie/interface";
import { createRadioArchetype } from "../../../internal/handheld-electronics/createRadioArchetype";
import type { AutoMovieArchetypeDevice } from "./AutoMovieArchetypeDevice";

/**
 * Constructs an upright two-way radio with a front speaker surface and
 * full-height grasp.
 */
export namespace AutoMovieArchetypeRadio {
  /**
   * Build a radio slab resting on its bottom edge, facing model `+Z`.
   *
   * The CP200d battery configuration pairs body depth and whole mass. A rear
   * grip spans the height, with aperture equal to case thickness.
   *
   * @param params Source, optional scene id and catalogue selection.
   * @param seed Draw a complete row when the selection is open.
   * @returns An upright device declaration.
   */
  export function create(
    params: AutoMovieArchetypeRadio.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeRadio.Affordance,
    AutoMovieArchetypeDevice.Dimension
  > {
    return createRadioArchetype(params, seed);
  }

  /* The parameters and affordance identifiers of {@link AutoMovieArchetypeRadio}. */
  /**
   * The Motorola CP200d's battery options, each fixing the radio's body depth
   * and whole mass:
   *
   * - `nimh1400`: the 1400 mAh NiMH battery, 42 mm deep and 406 g; the default.
   * - `liIon1600`: the 1600 mAh Li-ion battery, 39 mm and 341 g.
   * - `liIon2250`: the 2250 mAh Li-ion battery, 44 mm and 346 g.
   * - `liIon2900`: the 2900 mAh Li-ion battery, 44 mm and 348 g.
   */
  export type Model = "nimh1400" | "liIon1600" | "liIon2250" | "liIon2900";

  /**
   * Body width, height and battery-dependent thickness in metres, and mass in
   * kilograms.
   */
  export type Dimension = "height" | "mass" | "thickness" | "width";

  /** Full-height rear `grip` and `speaker` covering the front face. */
  export type Affordance = "grip" | "speaker";

  /** Optional scene ID and one CP200d battery configuration. */
  export interface IParams {
    location: IAutoMovieCompilerLocation;
    /** Scene object ID, defaulting to `device`. */
    id?: string;

    /** Selects a complete body and mass. */
    model?: Model;
  }
}
