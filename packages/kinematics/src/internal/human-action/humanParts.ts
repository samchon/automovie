import type {
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieCompilerRegistry as Registry,
  IAutoMovieMotionCompose,
  IAutoMovieMotionHumanInput,
  IAutoMovieResult,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";
import type { IHumanAction } from "./IHumanAction";

/** Bind named operands once per program occurrence while preserving declaration order. */
export function humanParts(
  law: Context.IData<IAutoMovieMotionCompose["law"]>,
  binding: Context.IData<IAutoMovieMotionHumanInput["binding"]>,
): IAutoMovieResult<readonly IHumanAction.Part[], Registry.IRelative<string>, null> {
  if (law.each || law.stages?.length || binding?.sided || binding?.instead || binding?.against)
    return motionFailure("motion.action", "service", law.base.type, "an admitted selection of the staged operands",
      "The action needs staged or conditional inputs.");
  const parts: IHumanAction.Part[] = [];
  for (const [index, part] of [law.base, ...law.parts, ...(law.tail ?? [])].entries()) {
    const path = index ? ["parts", index - 1] : ["base"];
    if (part.type === "inputs") {
      const group = binding?.groups?.[part.name];
      if (!group || !Object.hasOwn(binding!.groups!, part.name))
        return motionFailure("motion.action", "reference", part.name,
          "a declared operand group", "The operand group is absent.", path);
      parts.push(...group);
    } else if (part.type === "input") {
      const value = binding?.operands?.[part.name];
      if (!value && part.skipEmpty) continue;
      if (!value || !Object.hasOwn(binding!.operands!, part.name) || value.type !== part.operation)
        return motionFailure("motion.action", "parameter", part.name,
          "an operand of type " + part.operation, "The operand is absent or has the wrong law.", path);
      parts.push(value);
    } else parts.push(part);
  }
  return { success: true, value: parts };
}
