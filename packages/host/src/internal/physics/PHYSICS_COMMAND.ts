import type {
  IAutoMovieCompilerLocated,
  IAutoMovieCompilerMotion,
  IAutoMoviePhysicalPlaybackError,
  IAutoMoviePhysicalSimulation,
  IAutoMovieResult,
} from "@automovie/interface";

import { MEMORY_BUDGET_BYTES } from "../budget/MEMORY_BUDGET_BYTES";
import type { IHostCommand } from "../command/IHostCommand";
import type { IHostCommandContext } from "../command/IHostCommandContext";
import { PHYSICS_FORM } from "./PHYSICS_FORM";

/** Precompute a simulation archive from an authored production module. */
export const PHYSICS_COMMAND: IHostCommand = {
  name: "physics",
  summary: "Precompute a simulation's playback archive from an input module.",
  forms: [PHYSICS_FORM],
  options: [],
  async run({ root, args }: IHostCommandContext): Promise<number> {
    const { runPhysicsCommand } = await import("./runPhysicsCommand");
    const result: IAutoMovieResult<
      string,
      | IAutoMovieCompilerMotion.IFinding
      | IAutoMovieCompilerLocated<IAutoMoviePhysicalPlaybackError>,
      IAutoMoviePhysicalSimulation.IPrefix | null
    > = await runPhysicsCommand(root, args);
    if (result.success) {
      console.log(result.value);
      return 0;
    }
    console.error(
      JSON.stringify(
        {
          errors: result.errors,
          ...(result.errors.some(
            (
              error:
                | IAutoMovieCompilerMotion.IFinding
                | IAutoMovieCompilerLocated<IAutoMoviePhysicalPlaybackError>,
            ): boolean =>
              error.domain === "physical-playback" && error.kind === "budget",
          )
            ? {
                budget: {
                  allowedBytes: Number(args[2] ?? MEMORY_BUDGET_BYTES),
                  raise: `Give more bytes as the last argument: automovie ${PHYSICS_FORM}`,
                },
              }
            : {}),
          completed:
            result.value === null
              ? null
              : {
                  end: result.value.end,
                  rate: result.value.rate,
                  frames: result.value.frames.length,
                },
        },
        null,
        2,
      ),
    );
    return 1;
  },
};
