import type { IAutoMovieColor } from "@automovie/interface";

/** Looks and light of a road vehicle's lenses (linear RGB). */
export interface ICarLenses {
  readonly head: ICarLenses.Rgb;
  readonly tail: ICarLenses.ILens;
  readonly indicator: ICarLenses.ILens;
  readonly share: { readonly tail: number; readonly brake: number };
  readonly roughness: number;
}

export namespace ICarLenses {
  export type Rgb = Readonly<Pick<IAutoMovieColor, "r" | "g" | "b">>;
  export interface ILens {
    readonly unlit: Rgb;
    readonly lit: Rgb;
  }
}
