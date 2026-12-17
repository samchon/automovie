import type { IAutoMovieDependencyError } from "@automovie/interface";

import { dependencyCycleError } from "./dependencyCycleError";
import { labelDependencyCycles } from "./labelDependencyCycles";

/** Report one witness per cyclic strongly connected component. */
export function dependencyCycleErrors(
  inputs: readonly (readonly number[])[],
  consumers: readonly (readonly number[])[],
): IAutoMovieDependencyError[] {
  const labels: ReadonlyMap<number, number> = labelDependencyCycles(
    inputs,
    consumers,
  );
  const errors: IAutoMovieDependencyError[] = [];
  for (const start of Object.keys(inputs).map(Number))
    if (labels.get(start) === start) {
      const failure: IAutoMovieDependencyError | undefined =
        dependencyCycleError(inputs, labels, start);
      if (failure !== undefined) errors.push(failure);
    }
  return errors;
}
