import type { IAutoMovieModelDeclaration, IAutoMovieCompilerLocation } from "@automovie/interface";
import { createToothbrushArchetype } from "../../../internal/handheld-accessories/createToothbrushArchetype";
import type { AutoMovieArchetypeCareItem } from "./AutoMovieArchetypeCareItem";

/** Constructs a toothbrush with an upward bristle contact and a handle grip. */
export namespace AutoMovieArchetypeToothbrush {
  /**
   * Build a toothbrush with its butt at Z zero and bristles toward `+Z`.
   *
   * The measured bristle head sits at the far end with its working face
   * toward `+Y`.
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
  export type Dimension = "length" | "width" | "mass" | "headLength" | "headHeight";
  /** Measured inputs for the selected specimen. */
  export interface IParams {
    location: IAutoMovieCompilerLocation;
    id?: string;
    length: number;
    width: number;
    mass: number;
    headLength: number;
    headHeight: number;
  }
}
