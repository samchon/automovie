import type {
  IAutoMovieCompilerFinding,
  IAutoMovieConstraintError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { AutoMovieHostMotionTake } from "../../motionTake/AutoMovieHostMotionTake";
import type { IHostCommand } from "../command/IHostCommand";
import type { IHostCommandContext } from "../command/IHostCommandContext";
import { MOTION_TAKE_FORMS } from "./MOTION_TAKE_FORMS";

/** Save, reopen or branch a source-bound motion take. */
export const MOTION_TAKE_COMMAND: IHostCommand = {
  name: "motion-take",
  summary: "Save, open or branch a motion take bound to its source.",
  forms: MOTION_TAKE_FORMS,
  options: [],
  async run({ root, args, signal }: IHostCommandContext): Promise<number> {
    const { runMotionTakeCommand } = await import("./runMotionTakeCommand");
    const result: IAutoMovieResult<
      string,
      IAutoMovieConstraintError | IAutoMovieCompilerFinding,
      AutoMovieHostMotionTake.IOpenFallback | null
    > = await runMotionTakeCommand({
      root,
      args,
      // This command starts the process, so nothing of a production is loaded yet.
      loaded: { files: new Map(), installs: new Map() },
      signal,
    });
    for (const warning of result.warnings ?? [])
      console.warn(JSON.stringify(warning));
    if (!result.success) {
      for (const error of result.errors) console.error(JSON.stringify(error));
      if (result.value?.cut) {
        const { sequenceId, duration } = result.value.cut.production;
        console.log(JSON.stringify({ success: false, cut: { sequenceId, duration } }));
      }
      return 1;
    }
    console.log(result.value);
    return 0;
  },
};
