import type {
  IAutoMovieCompilerLocated,
  IAutoMovieCompilerMotion,
  IAutoMoviePhysicalPlaybackError,
  IAutoMoviePhysicalSimulation,
  IAutoMovieResult,
} from "@automovie/interface";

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
