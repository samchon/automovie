import { AutoMovieCompilerCheckJudging } from "@automovie/compiler";
import type { IAutoMovieProductionCheckMeasurement } from "@automovie/interface";

import type { AutoMovieHostProduction } from "../../../../production/AutoMovieHostProduction";
import { awaitProductionLoad } from "../../imports/awaitProductionLoad";

/** Compares one measured number with inclusive bounds. */
export const MEASURE_CHECK: AutoMovieHostProduction.ICheckKind<IAutoMovieProductionCheckMeasurement> =
  {
    kind: "measure",
    run: {
      format: 1,
      text: {
        operation: "measurement",
        stale:
          "The criterion or input bytes changed. Run the measurement again.",
        changed: "Inputs changed while the measurement ran. Run it again.",
      },
      inputs: (check, context) =>
        AutoMovieCompilerCheckJudging.criterion(check) === null
          ? context.hashInputs(check.inputs, { source: check.source })
          : Promise.resolve([]),
      execute: async (check, context) => {
        const refusal: AutoMovieCompilerCheckJudging.IVerdict | null =
          AutoMovieCompilerCheckJudging.criterion(check);
        if (refusal !== null) return { outcome: refusal };
        const value: number = await awaitProductionLoad(
          context.signal,
          async (): Promise<number> => check.measure(context.root),
        );
        return {
          outcome: AutoMovieCompilerCheckJudging.measurement(check, value),
          // JSON keeps only finite numbers; the outcome tells of any other.
          ...(Math.abs(value) < Infinity ? { observation: value } : {}),
        };
      },
      judge: (check, observation) =>
        AutoMovieCompilerCheckJudging.measurement(check, observation as number),
    },
  };
