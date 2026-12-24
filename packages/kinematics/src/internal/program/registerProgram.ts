import type {
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieCompilerSelection,
  IAutoMovieMotionDefinition,
  IAutoMovieCompilerRegistry as Registry,
} from "@automovie/interface";

import { motionFinding } from "../motion/motionFinding";
import type { IMotionProgram } from "./IMotionProgram";
import { admitProgram } from "./admitProgram";
import { programNode } from "./programNode";

const definition: Registry.IDefinition<IAutoMovieCompilerSelection<"program">, IMotionProgram, string, "content"> = {
  name: "motion.program",
  keying: "content",
  execute(context, { input }) {
    const root: Context.IData<IAutoMovieMotionDefinition> | null =
      programNode(context, input.id, input.scope ?? [], false);
    if (!root) return { success: false, value: null, errors: [
      motionFinding("motion.program", "reference", [], input.id, "a declared program",
        "No program exists in this scope.", "Select a declared program or supply a local definition."),
    ] };
    return admitProgram(context, root, input.scope ?? []);
  },
};

export function registerProgram(registry: Registry): (
  context: Context,
  key: Extract<Registry.IKey<IAutoMovieCompilerSelection<"program">>, { type: "content" }>,
) => ReturnType<typeof definition.execute> {
  return registry.register(definition);
}
