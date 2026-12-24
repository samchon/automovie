import type { IAutoMovieCompilerRegistry } from "@automovie/interface";
import type { AutoMoviePhysicsGarmentMotion as Garment } from "@automovie/physics";

import type { IReplayInput } from "./IReplayInput";
import { integrateReplay } from "./integrateReplay";
import { layGarment } from "./layGarment";

export function installReplay(registry: IAutoMovieCompilerRegistry) {
  const replay: ReturnType<typeof registry.register<IReplayInput, History, string, "content">> =
    registry.register<IReplayInput, History, string, "content">({
      name: "motion.soft",
      keying: "content",
      execute: (context, { input }) => {
        const below: Garment.ILayer[] = [];
        for (
          let one: IReplayInput | undefined = input.under;
          one;
          one = one.under
        ) {
          const solved = replay(context, { type: "content", input: one });
          if (!solved.success || !solved.value.success) return solved;
          const layer = layGarment(one, solved.value.value);
          if (layer) below.push(layer);
        }
        return {
          success: true,
          value: context.service(
            "physics.soft",
            (props: { input: IReplayInput; below: Garment.ILayer[] }) =>
              integrateReplay(props.input, props.below),
            { input, below },
          ),
        };
      },
    });
  return replay;
}

type History = ReturnType<typeof integrateReplay>;
