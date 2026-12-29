import type { IAutoMovieEnvironmentCarrier } from "@automovie/interface";

import type { AutoMovieEnvironmentTrack } from "../../primitives/AutoMovieEnvironmentTrack";

export function declareCarrier(
  props: AutoMovieEnvironmentTrack.IProps,
): IAutoMovieEnvironmentCarrier {
  return {
    ...props,
    type: "carrier",
    cars: props.cars.map(({ model, ...car }) => ({
      ...car,
      model: "part" in model || model.type === "model" || model.type === "supplied-model" ||
        (model.type === "reference" && model.target !== "part-model")
        ? model
        : { part: model },
    })),
  };
}
