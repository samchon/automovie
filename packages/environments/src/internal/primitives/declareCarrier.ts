import type { IAutoMovieEnvironmentCarrier } from "@automovie/interface";

import type { AutoMovieEnvironmentTrack } from "../../primitives/AutoMovieEnvironmentTrack";
import { asCarModel } from "./asCarModel";
import { shareModels } from "../shareModels";

export function declareCarrier(
  props: AutoMovieEnvironmentTrack.IProps,
): IAutoMovieEnvironmentCarrier {
  const share = shareModels();
  return {
    ...props,
    type: "carrier",
    cars: props.cars.map(({ model, ...car }) => ({
      ...car,
      model: share(asCarModel(model)),
    })),
    ...(props.stops === undefined ? {} : {
      stops: props.stops.map((stop) => {
        const { doors, fittings } = stop;
        if (!doors && !fittings) return stop;
        return {
          ...stop,
          ...(doors && { doors: {
            ...doors, fill: { ...doors.fill, model: share(doors.fill.model) },
          } }),
          ...(fittings && { fittings: fittings.map((fitting) => ({
            ...fitting, model: share(fitting.model),
          })) }),
        };
      }),
    }),
  };
}
