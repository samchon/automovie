import type {
  IAutoMovieEnvironmentCarrier,
  IAutoMovieEnvironmentCarrierCar,
  IAutoMovieEnvironmentModelSource,
} from "@automovie/interface";

import type { AutoMovieEnvironmentFixture } from "./AutoMovieEnvironmentFixture";
import { declareCarrier } from "../internal/primitives/declareCarrier";

export namespace AutoMovieEnvironmentTrack {
  export interface ICar extends Omit<IAutoMovieEnvironmentCarrierCar, "model"> {
    /** The vehicle whose running site meets the specified stop or distance. */
    readonly model: AutoMovieEnvironmentFixture.Source | IAutoMovieEnvironmentModelSource;
  }

  export interface IProps extends Omit<IAutoMovieEnvironmentCarrier, "type" | "cars"> {
    readonly cars: readonly ICar[];
  }

  /** Lay rails and stops along one way and locate each supplied car by its running site. */
  export function carrier(props: IProps): IAutoMovieEnvironmentCarrier {
    return declareCarrier(props);
  }
}
