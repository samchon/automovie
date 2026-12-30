import type { IAutoMovieEnvironmentCarrier } from "@automovie/interface";

import { AutoMovieEnvironmentLayout } from "../../templates/layout/AutoMovieEnvironmentLayout";
import type { AutoMovieEnvironmentLift } from "../../templates/lift/AutoMovieEnvironmentLift";
import { asCarModel } from "../primitives/asCarModel";

export function declareLift(
  props: AutoMovieEnvironmentLift.IProps,
): IAutoMovieEnvironmentCarrier {
  const { car, stops, ...shaft } = props;
  return AutoMovieEnvironmentLayout.lift({
    ...shaft,
    car: asCarModel(car),
    stops: Object.fromEntries(Object.entries(stops).map(([id, stop]) => [
      id,
      typeof stop === "object" && "height" in stop ? { ...stop, type: "height" as const } : stop,
    ] as const)),
  });
}
