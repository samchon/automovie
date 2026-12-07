import type { IAutoMovieRigidTransform } from "@automovie/interface";

import { prepareWardrobeHandPath } from "../../apparel/hands/prepareWardrobeHandPath";

/** Bind the paths to and from the waypoint above the supporting thigh. */
export function prepareVia(
  from: IAutoMovieRigidTransform,
  via: IAutoMovieRigidTransform,
  to: IAutoMovieRigidTransform,
  fromTime: number,
  viaTime: number,
  toTime: number,
): (t: number) => IAutoMovieRigidTransform {
  const before = prepareWardrobeHandPath(from, via);
  const after = prepareWardrobeHandPath(via, to);
  const rise: number = 1 / (viaTime - fromTime);
  const fall: number = 1 / (toTime - viaTime);
  return (t): IAutoMovieRigidTransform => {
    if (t === viaTime) return via;
    return t < viaTime
      ? before((t - fromTime) * rise)
      : after((t - viaTime) * fall);
  };
}
