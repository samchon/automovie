import type { IAutoMovieModelDeclaration, IAutoMovieCompilerLocation } from "@automovie/interface";
import { createCombArchetype } from "../../../internal/handheld-accessories/createCombArchetype";
import type { AutoMovieArchetypeCareItem } from "../equipment/AutoMovieArchetypeCareItem";

/**
 * Constructs a pocket comb with a sideways spine grip and downward working
 * edge.
 */
export namespace AutoMovieArchetypeComb {
  /**
   * Build a pocket comb with its length along model `+Z`.
   *
   * The teeth are one block below the spine. The grip faces `+X` and the
   * teeth's `face` points down along `-Y`.
   *
   * @param params Source and specimen measurements in metres, kilograms and degrees.
   * @param seed Optional stream for catalogue choices and tube length.
   * @returns The model declaration with grip and working contacts.
   */
  export function create(
    params: AutoMovieArchetypeComb.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeComb.Affordance,
    AutoMovieArchetypeCareItem.Dimension
  > {
    return createCombArchetype(params, seed);
  }

  /** Lateral `grip` along the spine and downward `face` along the teeth. */
  export type Affordance = "face" | "grip";

  /**
   * Metre-valued length along Z, height as `width` and thickness along X. Mass
   * is in kilograms.
   */
  export type Dimension = "length" | "width" | "thickness" | "mass";
  /** Measured inputs for the selected specimen. */
  export interface IParams {
    location: IAutoMovieCompilerLocation;
    id?: string;
    length: number;
    width: number;
    thickness: number;
    mass: number;
  }
}
