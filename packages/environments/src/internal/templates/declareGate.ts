import type { IAutoMoviePartSpace } from "@automovie/interface";

import type { AutoMovieEnvironmentGate } from "../../templates/gate/AutoMovieEnvironmentGate";
import { AutoMovieEnvironmentSpace } from "../../primitives/AutoMovieEnvironmentSpace";

export function declareGate(
  props: AutoMovieEnvironmentGate.IProps,
): IAutoMoviePartSpace {
  const { id, thresholds, maxActive } = props;
  return {
    ...AutoMovieEnvironmentSpace.compose({
      id,
      places: thresholds.map(({ placement }) => placement),
    }),
    controlLimits: [{
      id, maxActive,
      members: thresholds.map(({ placement, control, active }) => ({
        thing: [placement.name], control, active,
      })),
    }],
  };
}
