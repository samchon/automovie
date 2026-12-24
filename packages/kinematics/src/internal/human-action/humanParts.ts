import type {
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieMotionCompose,
  IAutoMovieMotionHumanInput,
  IAutoMovieResult,
  IAutoMovieCompilerRegistry as Registry,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";
import type { IHumanAction } from "./IHumanAction";
import { pairedArms } from "./pairedArms";

/** Bind named operands once per program occurrence while preserving declaration order. */
export function humanParts(
  law: Context.IData<IAutoMovieMotionCompose["law"]>,
  binding: Context.IData<IAutoMovieMotionHumanInput["binding"]>,
): IAutoMovieResult<readonly IHumanAction.Part[], Registry.IRelative<string>, null> {
  if (
    law.each?.over?.length ||
    law.each?.at === "beforeBase" ||
    law.stages?.length ||
    binding?.sided ||
    binding?.instead ||
    binding?.against
  )
    return motionFailure("motion.action", "service", law.base.type, "an admitted selection of the staged operands",
      "The action needs staged or conditional inputs.");
  const parts: IHumanAction.Part[] = [];
  for (const [index, part] of [law.base, ...law.parts].entries()) {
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
      if (
        !value ||
        !Object.hasOwn(binding!.operands!, part.name) ||
        value.type !== part.operation
      )
        return motionFailure("motion.action", "parameter", part.name,
          "an operand of type " + part.operation, "The operand is absent or has the wrong law.", path);
      parts.push(value);
    } else parts.push(part);
  }
  if (law.each) {
    const { name, operations } = law.each;
    const rows = binding?.groups?.[name];
    if (!rows || !Object.hasOwn(binding!.groups!, name))
      return motionFailure("motion.action", "reference", name, "an ordered operand group",
        "The repeated parts have no input group.", ["each", "name"]);
    if (!operations.length || rows.length % operations.length)
      return motionFailure("motion.action", "parameter", rows.length, "complete rows of operands",
        "The operand count does not match the declared row width.", ["each"]);
    for (const [index, value] of rows.entries()) {
      const operation = operations[index % operations.length]!;
      if (value.type !== operation) return motionFailure("motion.action", "parameter", value.type,
        operation, "The operand does not match the operation at this position.", ["groups", name, index]);
      parts.push(value);
    }
  }
  for (const part of law.tail ?? []) parts.push(part);
  for (let i = parts.length - 1; i >= 0; --i) {
    const part = parts[i]!;
    if (
      part.type === "stand" &&
      part.props.sway !== undefined &&
      !(part.props.sway >=
      0)
    ) {
      const refusal = motionFailure(
        "motion.stand",
        "parameter",
        part.props.sway,
        "a nonnegative sway amplitude in metres",
        "A root mean square displacement cannot be negative.",
        ["parts", i, "props", "sway"],
      );
      const finding = {
        ...refusal.errors[0]!,
        axis: "sway",
        feasible: {
          kind: "range" as const,
          minimum: 0,
          maximum: null,
          unit: "m",
        },
      };
      return { ...refusal, errors: [finding] };
    }
    if (part.type !== "reachBoth") continue;
    if (part.clock) return motionFailure("motion.reach", "service", i, "the enclosing reach clock",
      "This pair requests a separate approach clock.", ["parts", i, "clock"]);
    const { left, right } = part.props;
    if (left.side !== "left" || right.side !== "right")
      return motionFailure("motion.reach", "conflict", i, "one goal for each matching arm",
        "The declared hand disagrees with its slot.", ["parts", i, "props"]);
    parts.splice(i, 1, ...pairedArms(left, right));
  }
  return { success: true, value: parts };
}
