import type {
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import type { IPerformanceCall } from "../performance/IPerformanceCall";

export function entryPolicy(
  call: IPerformanceCall,
): Context.IData<Pick<IAutoMovieMotionHumanPrepared, "family" | "accepts">> | null {
  for (const command of call.program.commands) {
    // A nested invocation can select a different first composition. Its
    // entry cannot be inferred from a later top-level output.
    if (command.type === "call" || command.type === "repeat" || command.type === "choice") return null;
    if (command.type !== "compose" || !call.program.outputs.includes(command.id)) continue;
    const input: typeof call.action.bindings[number] | undefined =
      call.action.bindings.find((item) => item.name === command.input);
    if (input?.type !== "human" || input.performer !== call.performer) return null;
    const { policy } = command.law;
    return {
      family: input.binding?.family ?? policy.family,
      accepts: input.binding?.accepts ?? policy.accepts,
    };
  }
  return null;
}
