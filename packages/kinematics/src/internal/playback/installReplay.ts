import type { IAutoMovieCompilerRegistry } from "@automovie/interface";

import type { IReplayInput } from "./IReplayInput";
import { integrateReplay } from "./integrateReplay";

export function installReplay(registry: IAutoMovieCompilerRegistry) {
  return registry.register<IReplayInput, ReturnType<typeof integrateReplay>, string, "content">({
    name: "motion.soft", keying: "content",
    execute: (context, { input }) => ({
      success: true, value: context.service("physics.soft", integrateReplay, input),
    }),
  });
}
