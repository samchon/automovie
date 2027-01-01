import type {
  IAutoMovieEnvironmentControlLimit,
  IAutoMoviePartSpace,
} from "@automovie/interface";

import type { AutoMovieEnvironmentGate } from "../../templates/gate/AutoMovieEnvironmentGate";
import { AutoMovieEnvironmentSpace } from "../../primitives/AutoMovieEnvironmentSpace";

export function declareGate(
  props: AutoMovieEnvironmentGate.IProps,
): IAutoMoviePartSpace {
  const { id, thresholds, maxActive } = props;
  const members: IAutoMovieEnvironmentControlLimit.IMember[] = [];
  const places = thresholds.map(({ placement, control, active }) => {
    const { name, use: { copies } } = placement;
    if (copies === undefined) members.push({ thing: [name], control, active });
    else copies.forEach(({ key }) => {
      members.push({ thing: [name, key], control, active });
    });
    return placement;
  });
  return {
    ...AutoMovieEnvironmentSpace.compose({ id, places }),
    controlLimits: [{ id, maxActive, members }],
  };
}
