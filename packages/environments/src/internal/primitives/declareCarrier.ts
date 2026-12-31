import type { IAutoMovieEnvironmentCarrier } from "@automovie/interface";

import type { AutoMovieEnvironmentTrack } from "../../primitives/AutoMovieEnvironmentTrack";
import { asCarModel } from "./asCarModel";

export function declareCarrier(
  props: AutoMovieEnvironmentTrack.IProps,
): IAutoMovieEnvironmentCarrier {
  return {
    ...props,
    type: "carrier",
    cars: props.cars.map(({ model, ...car }) => ({ ...car, model: asCarModel(model) })),
  };
}
