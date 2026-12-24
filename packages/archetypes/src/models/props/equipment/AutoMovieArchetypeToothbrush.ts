import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieModelYieldSqueeze,
} from "@automovie/interface";

import { createToothbrushArchetype } from "../../../internal/handheld-accessories/createToothbrushArchetype";
import type { AutoMovieArchetypeCareItem } from "./AutoMovieArchetypeCareItem";

/** Constructs a toothbrush with an upward bristle contact and a handle grip. */
export namespace AutoMovieArchetypeToothbrush {
  /**
   * Build a toothbrush with its butt at Z zero and bristles toward `+Z`.
   *
   * The measured head sits at the far end with three rows of tufts, whose tips
   * are the working face toward `+Y`.
   *
   * @param params Source and specimen measurements in metres, kilograms and degrees.
   * @param seed Optional stream for catalogue choices and tube length.
   * @returns The model declaration with grip and working contacts.
   */
  export function create(
    params: AutoMovieArchetypeToothbrush.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeToothbrush.Affordance,
    AutoMovieArchetypeCareItem.Dimension
  > {
    return createToothbrushArchetype(params, seed);
  }

  /** Power `grip` at the handle midpoint and upward `face` on the bristle head. */
  export type Affordance = "face" | "grip";

  /**
   * Overall length along Z and handle diameter as `width`, in metres. Mass is
   * in kilograms.
   */
  export type Dimension =
    | "length"
    | "width"
    | "mass"
    | "headLength"
    | "headHeight"
    | "bristleHeight"
    | "tuftGap";
  /** Measured inputs for the selected specimen. */
  export interface IParams {
    location?: IAutoMovieCompilerLocation;
    id?: string;
    length: number;
    width: number;
    mass: number;
    headLength: number;
    /** Height of the head with its bristles. */
    headHeight: number;
    /** Length of the bristles, less than `headHeight`; 0.6 of it when absent. */
    bristleHeight?: number;
    /** Least space between two tufts of a row; 0.08 of the width when absent. */
    tuftGap?: number;
    /** How deep one tuft gives under measured loads; absent, it stands stiff. */
    squeeze?: IAutoMovieModelYieldSqueeze;
  }
}
