import type {
  IAutoMovieHumanBodyMeasures,
  IAutoMovieHumanInput,
  IAutoMovieModelProducts,
} from "@automovie/interface";

/** Pure calibrated skeleton, native bind, resolved measures and observations. */
export interface IHumanParameterRig
  extends Required<
    Pick<IAutoMovieModelProducts.ISkinPreparation, "skeleton" | "bind">
  > {
  readonly measures: IAutoMovieHumanBodyMeasures;
  readonly observations: readonly IAutoMovieHumanInput.IObservation[];
}
