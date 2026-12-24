import type {
  IAutoMovieHumanPreparedSkin,
  IAutoMovieModelProducts,
} from "@automovie/interface";

export interface IRegisteredHumanSkin {
  readonly prepared: IAutoMovieHumanPreparedSkin;
  readonly skin: IAutoMovieModelProducts.ISkin;
}
