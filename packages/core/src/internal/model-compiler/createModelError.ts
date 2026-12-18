import type { IAutoMovieArchetypeError } from "@automovie/interface";

import type { IModelErrorInput } from "./IModelErrorInput";
import { describeModelFeasibility } from "./describeModelFeasibility";

/** Create a finding about one declared or requested input of a model. */
export function createModelError(
  props: IModelErrorInput,
): IAutoMovieArchetypeError {
  const feasible: IAutoMovieArchetypeError["feasible"] = props.feasible ?? null;
  return {
    ...props,
    domain: "archetype",
    severity: "error",
    path: props.path ?? props.axis,
    expected:
      feasible === null ? props.reason : describeModelFeasibility(feasible),
    feasible,
  };
}
