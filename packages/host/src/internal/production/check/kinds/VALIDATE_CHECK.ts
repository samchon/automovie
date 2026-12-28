import type { IAutoMovieProductionCheckValidation } from "@automovie/interface";

import type { AutoMovieHostProduction } from "../../../../production/AutoMovieHostProduction";
import { awaitProductionLoad } from "../../imports/awaitProductionLoad";
import { describeProductionValidation } from "../describeProductionValidation";

/**
 * Keeps the result of a headless SDK operation. The installed SDK is one of
 * its inputs, because the operation runs in it.
 */
export const VALIDATE_CHECK: AutoMovieHostProduction.ICheckKind<IAutoMovieProductionCheckValidation> =
  {
    kind: "validate",
    run: {
      format: 1,
      text: {
        operation: "validation",
        stale:
          "The criterion, inputs or AutoMovie SDK changed. Run the validation again.",
        changed:
          "Inputs or the AutoMovie SDK changed while validation ran. Run it again.",
      },
      inputs: async (check, context) => [
        ...(await context.hashInputs(check.inputs, { source: check.source })),
        ["AutoMovie SDK", await context.readSdkIdentity()],
      ],
      execute: async (check, context) => {
        const validation: IAutoMovieProductionCheckValidation.IResult =
          await awaitProductionLoad(
            context.signal,
            async (): Promise<IAutoMovieProductionCheckValidation.IResult> =>
              check.validate(context.root),
          );
        return {
          outcome: {
            state: validation.success ? "passed" : "failed",
            message: describeProductionValidation(validation),
            validation,
          },
        };
      },
    },
  };
