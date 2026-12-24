import type { IAutoMovieCreateSourceOracle } from "@automovie/interface";

import { evaluateConstraint } from "../validation-diagnostics/evaluateConstraint";
import { createSourceOracle } from "./createSourceOracle";

/** Bind the world once and report unknown sets or invalid indices at their use. */
export function preparePopulationQueries(
  input: IAutoMovieCreateSourceOracle.IProps,
) {
  return evaluateConstraint("$input", () => {
    const oracle = createSourceOracle(input);
    return {
      distance: oracle.distance,
      groundHeight: oracle.groundHeight,
      formationSlot: (id: string, slot: number) =>
        evaluateConstraint("$input.formationRuntime", () =>
          oracle.formationSlot(id, slot),
        ),
      instanceSlot: (id: string) =>
        evaluateConstraint("$input.instanceSetRuntime", () => {
          const read = oracle.instanceSlot(id);
          return (slot: number) =>
            evaluateConstraint("$input.slot", () => read(slot));
        }),
    };
  });
}
