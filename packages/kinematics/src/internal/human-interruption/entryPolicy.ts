import type {
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieMotionCall,
  IAutoMovieMotionHumanPrepared,
} from "@automovie/interface";

import type { IPerformanceCall } from "../performance/IPerformanceCall";
import type { IMotionProgram } from "../program/IMotionProgram";

export function entryPolicy(
  call: IPerformanceCall,
): Context.IData<Pick<IAutoMovieMotionHumanPrepared, "family" | "accepts">> | null {
  type Read = (name: string) => typeof call.action.bindings[number] | undefined;
  type Policy = Context.IData<Pick<IAutoMovieMotionHumanPrepared, "family" | "accepts">>;
  // Follow the first composition that executeProgram would enter. Only
  // forwarded inputs are available before the successor has been placed.
  function first(
    program: IMotionProgram,
    read: Read,
    port?: string,
  ): Policy | null | undefined {
    for (const [index, command] of program.commands.entries()) {
      if (command.type === "compose") {
        if (
          port === undefined ? !program.outputs.includes(command.id) : port !== command.id
        )
          continue;
        const input: ReturnType<Read> = read(command.input);
        if (input?.type !== "human" || input.performer !== call.performer)
          return null;
        const { policy } = command.law;
        return {
          family: input.binding?.family ?? policy.family,
          accepts: input.binding?.accepts ?? policy.accepts,
        };
      }
      let branch: number = 0;
      let child: Context.IData<IAutoMovieMotionCall>;
      if (command.type === "choice") {
        if (typeof command.selector !== "string") return null;
        const label: ReturnType<Read> = read(command.selector);
        if (label?.type !== "selector") return null;
        branch = command.cases.findIndex((item) => item.label === label.value);
        if (branch < 0) return null;
        child = command.cases[branch]!.call;
      } else if (command.type === "repeat") child = command.body;
      else if (command.type === "call") child = command;
      else continue;
      const entry: Policy | null | undefined = first(
        program.children[index]![branch]!,
        (name) => {
          const arg: typeof child.bindings[number] | undefined = child.bindings.find(
            (item) => item.target === name,
          );
          return arg?.type === "input" ? read(arg.source) : undefined;
        },
        child.port,
      );
      if (entry !== undefined) return entry;
    }
    return undefined;
  }
  return first(call.program, (name) => call.action.bindings.find((item) => item.name === name)) ??
    null;
}
