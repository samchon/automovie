import type { IAutoMovieGarmentCut } from "../garment";

/** A flat garment cut without a wearer. */
export interface IAutoMovieFilmDeliveryGarment {
  readonly type: "garment";
  readonly cut: IAutoMovieGarmentCut;
}
