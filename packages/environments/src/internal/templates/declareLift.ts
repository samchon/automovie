import type { IAutoMovieEnvironmentCarrier } from "@automovie/interface";

import { AutoMovieEnvironmentLayout } from "../../templates/layout/AutoMovieEnvironmentLayout";
import type { AutoMovieEnvironmentLift } from "../../templates/lift/AutoMovieEnvironmentLift";

export function declareLift(
  props: AutoMovieEnvironmentLift.IProps,
): IAutoMovieEnvironmentCarrier {
  const { stops, ...shaft } = props;
  return AutoMovieEnvironmentLayout.lift({
    ...shaft,
    stops: Object.fromEntries(Object.entries(stops).map(([id, stop]) => [
      id,
      typeof stop === "object" && "height" in stop ? { ...stop, type: "height" as const } : stop,
    ] as const)),
  });
}
