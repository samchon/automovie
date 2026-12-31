import type { IAutoMovieEnvironmentControlLimit, IAutoMoviePartSpace } from "@automovie/interface";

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
      members: thresholds.flatMap(({ placement: { name, use }, control, active }):
        IAutoMovieEnvironmentControlLimit.IMember[] =>
        use.copies === undefined
          ? [{ thing: [name], control, active }]
          : use.copies.map(({ key }) => ({ thing: [name, key], control, active })),
      ),
    }],
  };
}
