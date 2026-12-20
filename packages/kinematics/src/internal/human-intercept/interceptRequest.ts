import type {
  IAutoMovieCompilerRegistry as Registry,
  IAutoMovieResult,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";
import type { IPerformanceCall } from "../performance/IPerformanceCall";
import type { IInterceptRequest } from "./IInterceptRequest";

export function interceptRequest(
  { performer, action, program }: IPerformanceCall,
  start: number,
): IAutoMovieResult<IInterceptRequest | null, Registry.IRelative<string>, null> {
  for (const command of program.commands) {
    if (command.type !== "compose" || !program.outputs.includes(command.id)) continue;
    const { law } = command;
    const input: typeof action.bindings[number] | undefined = action.bindings.find((item) => item.name === command.input);
    if (input?.type !== "human") continue;
    const { binding } = input;
    const sequence = law.timing.type === "input" ? binding?.timing
      : law.timing.type === "sequence" ? law.timing.props : undefined;
    const opening = sequence?.phases[0];
    const length = opening?.length;
    if (!sequence || !opening || !length || typeof length === "number" || length.type !== "operation" ||
        length.end !== "caught") continue;
    const operand = length.operation;
    const layer = law.parts[0];
    if (operand.type !== "input" || layer?.type !== "input" || layer.operation !== "intercept" ||
        operand.name !== layer.name || !binding?.operands || !Object.hasOwn(binding.operands, operand.name))
      return motionFailure("motion.intercept", "reference", action.id, "one named interception",
        "The approach must read the same catch as the receiving hands.", ["timing", "phases", 0, "length"]);
    const part = binding.operands[operand.name];
    if (part?.type !== "intercept" || input.performer !== performer)
      return motionFailure("motion.intercept", "reference", operand.name, "the receiver's interception operand",
        "The selected input does not bind this catch.", ["operands", operand.name]);
    const give = sequence.phases[1];
    const { props } = part;
    if (program.commands.length !== 1 || program.outputs.length !== 1 || action.bindings.length !== 1 ||
        law.base.type !== "entered" || law.base.bindEnds || layer.at || layer.requires?.length ||
        (layer.over && (layer.over.length !== 1 || layer.over[0] !== "base")) ||
        law.base.props.require || law.base.props.releaseArm || law.parts.length !== 1 || law.tail?.length ||
        law.each || law.stages?.length || binding.cycle || binding.sided || binding.against || binding.instead ||
        binding.lengths || sequence.phases.length !== 2 || !give || typeof give.length !== "number" ||
        !opening.fixed || !give.fixed || length.start !== undefined || opening.name === give.name ||
        opening.name === "start" || opening.name === "end" || give.name === "start" || give.name === "end" ||
        (props.start !== undefined && props.start !== "start" && props.start !== opening.name) ||
        props.time !== give.name || (props.end !== undefined && props.end !== "end"))
      return motionFailure("motion.intercept", "service", action.id, "a fixed approach followed by a timed give",
        "The receiver requires a different clock or another body layer.", ["timing"]);
    if (!(give.length > 0 && give.length < Infinity))
      return motionFailure("motion.intercept", "timing", action.id, "a positive give in seconds",
        "The incoming velocity needs time to reach rest.", ["timing", "phases", 1, "length"]);
    return { success: true, value: {
      performer, action: action.id, occurrence: { root: program.id, path: [command.id], iterations: [] },
      part, start, give: give.length,
    } };
  }
  return { success: true, value: null };
}
