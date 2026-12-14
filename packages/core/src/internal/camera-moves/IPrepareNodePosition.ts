import type { IAutoMovieSampledChannel } from "@automovie/interface";

import type { IPointAt } from "./IPointAt";

export type IPrepareNodePosition = (
  sampled: readonly (IAutoMovieSampledChannel | undefined)[],
) => IPointAt;
