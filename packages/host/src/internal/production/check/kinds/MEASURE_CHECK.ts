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
        context.hashInputs(check.inputs, { source: check.source }),
      execute: async (check, context) => {
        if (!isOrdered(check))
          return {
            outcome: {
              state: "failed",
              message:
                "Provide a unit and at least one bound, with the minimum not above the maximum.",
            },
          };
        const value: number = await awaitProductionLoad(
          context.signal,
          async (): Promise<number> => check.measure(context.root),
        );
        return {
          outcome: judge(check, value),
          // JSON keeps only finite numbers; the outcome tells of any other.
          ...(Math.abs(value) < Infinity ? { observation: value } : {}),
        };
      },
      judge: (check, observation) => judge(check, observation as number),
    },
  };

/** Require a reported unit and at least one bound, in order. */
function isOrdered(check: IAutoMovieProductionCheckMeasurement): boolean {
  const { minimum, maximum }: IAutoMovieProductionCheckMeasurement = check;
  return (
    check.unit.trim().length !== 0 &&
    (minimum !== undefined || maximum !== undefined) &&
    (minimum ?? -Infinity) <= (maximum ?? Infinity)
  );
}

/** Pass a value within the bounds, so a value that is no number fails. */
function judge(
  check: IAutoMovieProductionCheckMeasurement,
  value: number,
): AutoMovieHostProduction.ICheckOutcome {
  const { minimum, maximum }: IAutoMovieProductionCheckMeasurement = check;
  return {
    state:
      value >= (minimum ?? -Infinity) && value <= (maximum ?? Infinity)
        ? "passed"
        : "failed",
    message: `${value} ${check.unit}. Required ${minimum ?? "−∞"} through ${maximum ?? "∞"} ${check.unit}.`,
  };
}
