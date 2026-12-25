import type { IAutoMovieCreateSourceOracle } from "@automovie/interface";

import { evaluateConstraint } from "../validation-diagnostics/evaluateConstraint";
import { createSourceOracle } from "./createSourceOracle";

/** Bind the world once and report unknown populations or invalid indices at their use. */
export function preparePopulationQueries(
  input: IAutoMovieCreateSourceOracle.IProps,
) {
  return evaluateConstraint("$input", () => {
    const oracle = createSourceOracle(input);
    return {
      distance: oracle.distance,
      groundHeight: oracle.groundHeight,
      populationSlot: (id: string) =>
        evaluateConstraint("$input.populations", () => {
          const read = oracle.populationSlot(id);
          return (slot: number) =>
            evaluateConstraint("$input.slot", () => read(slot));
        }),
    };
  });
}
