import type { IAutoMovieHumanOralAnatomy } from "@automovie/interface";

/** Rest skin and its opening control in metres, with oral bounds in millimetres. */
export interface IHumanOralTransferInput {
  positions: ArrayLike<number>;
  indices: ArrayLike<number>;
  mouth: IAutoMovieHumanOralAnatomy;
  lining: Uint8Array;
  /** One where lining rides a fixed or moving bone. */
  attached: Uint8Array;
  pivot: readonly number[];
  jawWeights: Float64Array;
  opening: Float64Array;
}
