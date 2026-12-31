import type { IAutoMovieCompilerLocation } from "@automovie/interface";

/** Scene ID, outside sizes and mass, common to a basket, a coffer, a crate and a pod. */
export interface IScenicContainerInputs
  extends Partial<Record<IScenicContainerInputs.Dimension, number>> {
  readonly location?: IAutoMovieCompilerLocation;

  /** Scene object ID, defaulting to `scenicContainer`. */
  id?: string;
}
export namespace IScenicContainerInputs {
  /**
   * The forms, from ancient to fictional future: a `coilBasket`, a
   * `woodenFishBasket`, a `plankCoffer`, a `moldedCrate` and a `cargoPod`.
   */
  export type Kind =
    | "coilBasket"
    | "woodenFishBasket"
    | "plankCoffer"
    | "moldedCrate"
    | "cargoPod";

  /**
   * Exterior width along X, depth along Z and height along Y in metres, and
   * mass in kilograms.
   */
  export type Dimension = "width" | "depth" | "height" | "mass";
}
