import type { IAutoMovieCompilerEnvironment } from "@automovie/interface";

import type { IPerformanceSnapshot } from "../performance/IPerformanceSnapshot";
import { withoutValue } from "../query-answer/withoutValue";
import type { IFloor } from "./IFloor";

export function preparedFloor(
  { environment, selection }: IPerformanceSnapshot, service: IAutoMovieCompilerEnvironment,
): IFloor | undefined {
  if (!environment) return undefined;
  const key: IAutoMovieCompilerEnvironment.IKey = {
    target: "environment",
    id: environment.id,
    scope: environment.type === "reference"
      ? environment.scope
      : [...(selection.scope ?? []), { type: "performance", id: selection.id }],
  };
  return {
    within(bound) {
      const answer = service.collisionWithin({ environment: key, bound });
      return answer.success ? answer : withoutValue(answer);
    },
    at(point) {
      const answer = service.ground({ environment: key, ...point });
      return answer.success ? answer : withoutValue(answer);
    },
  };
}
