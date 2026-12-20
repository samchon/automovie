import type { IAutoMovieCompilerEnvironment } from "@automovie/interface";

import type { IPerformanceSnapshot } from "../performance/IPerformanceSnapshot";
import type { IFloor } from "./IFloor";

export function preparedFloor(
  { environment, selection }: IPerformanceSnapshot, service: IAutoMovieCompilerEnvironment,
): IFloor | undefined {
  if (!environment) return undefined;
  const key: IAutoMovieCompilerEnvironment.IKey = {
    target: "environment", id: environment.id, scope: environment.type === "reference" ? environment.scope
      : [...(selection.scope ?? []), { type: "performance", id: selection.id }],
  };
  return {
    within: (bound) => service.collisionWithin({ environment: key, bound }),
    at: (point) => service.ground({ environment: key, ...point }),
  };
}
