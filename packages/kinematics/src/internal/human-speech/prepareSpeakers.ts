import type {
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieMotionHumanInput,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import type { IPerformanceCall } from "../performance/IPerformanceCall";
import type { IMotionProgram } from "../program/IMotionProgram";

/**
 * Find the actions that declare a line of one performer, so that a cue within
 * the line waits for them and for no other. An action may choose between inputs
 * as it is entered, so a declared line need not be spoken.
 */
export function prepareSpeakers(
  calls: readonly IPerformanceCall[],
): (performer: string, line: string) => readonly IPerformanceCall[] {
  let performers: Map<string, Map<string, IPerformanceCall[]>> | undefined;
  function declare(
    call: IPerformanceCall,
    lines: Map<string, IPerformanceCall[]>,
  ): void {
    function read(part: { readonly type: string }): void {
      const typed = part as IHumanAction.Part;
      if (typed.type !== "speak") return;
      const { line } = typed.props.speech;
      const speakers: IPerformanceCall[] = lines.get(line) ?? [];
      if (!speakers.includes(call)) speakers.push(call);
      lines.set(line, speakers);
    }
    function bound(
      input: Context.IData<IAutoMovieMotionHumanInput["binding"]>,
    ): void {
      if (!input) return;
      const { operands, groups, sided, against, instead } = input;
      Object.values(operands ?? {}).forEach(read);
      for (const rows of Object.values(groups ?? {})) rows.forEach(read);
      for (
        const other of
        [sided?.left, sided?.right, against?.match, against?.otherwise, instead?.play]
      )
        bound(other);
    }
    function perform(program: IMotionProgram): void {
      for (const command of program.commands) if (command.type === "compose")
        [command.law.base, ...command.law.parts, ...command.law.tail ?? []].forEach(read);
      for (const children of program.children) children.forEach(perform);
    }
    for (const input of call.action.bindings)
      if (input.type === "human") bound(input.binding);
    perform(call.program);
  }
  return (performer, line) => {
    if (!performers) {
      performers = new Map();
      for (const call of calls) {
        const lines: Map<string, IPerformanceCall[]> = performers.get(call.performer) ??
          new Map();
        performers.set(call.performer, lines);
        declare(call, lines);
      }
    }
    return performers.get(performer)?.get(line) ?? [];
  };
}
