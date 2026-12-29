import type { IAutoMovieEnvironmentFinish } from "@automovie/interface";

import { finishOf } from "./finishOf";

export function declareFinish({ color, stated }: {
  color: string;
  stated?: Omit<IAutoMovieEnvironmentFinish, "color">;
}): IAutoMovieEnvironmentFinish {
  return finishOf(color, stated);
}
