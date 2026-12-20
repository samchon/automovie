import type { IAutoMovieModelDeclaration, IAutoMovieCompilerLocation } from "@automovie/interface";
import { createLipstickArchetype } from "../../../internal/handheld-accessories/createLipstickArchetype";
import type { AutoMovieArchetypeCareItem } from "./AutoMovieArchetypeCareItem";

/** Constructs an exposed lipstick tip and a precision grip on its case. */
export namespace AutoMovieArchetypeLipstick {
  /**
   * Build a horizontal lipstick case with its exposed bullet facing `+Z`.
   *
   * The case starts at Z zero. The bullet extends beyond the measured case and
   * its tip is the axial `face`.
   *
   * @param params Source and specimen measurements in metres, kilograms and degrees.
   * @param seed Optional stream for catalogue choices and tube length.
   * @returns The model declaration with grip and working contacts.
   */
  export function create(
    params: AutoMovieArchetypeLipstick.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeLipstick.Affordance,
    AutoMovieArchetypeCareItem.Dimension
  > {
    return createLipstickArchetype(params, seed);
  }

  /**
   * Precision `grip` across the case and axial `face` at the exposed bullet
   * tip.
   */
  export type Affordance = "face" | "grip";

  /**
   * Overall length and case diameter as `width` in metres. Mass is in
   * kilograms.
   */
  export type Dimension = "mass" | "exposure" | "tipDiameter" | "caseLength" | "width" | "length";
  /** Measured inputs for the selected specimen. */
  export interface IParams {
    location: IAutoMovieCompilerLocation;
    id?: string;
    mass: number;
    exposure: number;
    tipDiameter: number;
  }
}
