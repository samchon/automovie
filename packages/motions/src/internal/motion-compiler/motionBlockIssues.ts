import type {
  IAutoMovieMotionBinding,
  IAutoMovieMotionProgramError,
} from "@automovie/interface";

import type { IMotionArgumentSource } from "./IMotionArgumentSource";
import type { IMotionBlock } from "./IMotionBlock";
import type { IMotionScope } from "./IMotionScope";
import { motionInputPath } from "./motionInputPath";
import { motionOccurrence } from "./motionOccurrence";
import { motionProgramError } from "./motionProgramError";

/** Validate input categories without touching live values or an unselected arm. */
export function motionBlockIssues(
  block: IMotionBlock,
  scope: IMotionScope,
  order: readonly number[],
  env: ReadonlyMap<string, IAutoMovieMotionBinding>,
  errors: IAutoMovieMotionProgramError[],
  observing: boolean,
  publishing: boolean,
  supplied?: ReadonlyMap<string, IMotionArgumentSource>,
): void {
  let missing: Set<string> | undefined;
  for (const slot of order) {
    const op: (typeof block.definition.commands)[number] = block.definition.commands[slot]!;
    if (
      op.type === "emit" &&
      !observing &&
      !(publishing &&
      block.requested.has(slot))
    )
      continue;
    for (const [name, type, field] of block.signatures[slot]!.inputs) {
      if (missing?.has(name) || supplied?.has(name)) continue;
      const input: IAutoMovieMotionBinding | undefined = env.get(name);
      // Capture needs an admitted movement, a plane needs a launch and a
      // response needs a hit. Only validate headers until the guard passes.
      if (
        input === undefined &&
        (op.type === "capture" ||
        type === "flightPlane" ||
        type === "flightBounce")
      )
        continue;
      if (input?.type !== type) {
        (missing ??= new Set()).add(name);
        errors.push(
          motionProgramError(
            `${motionInputPath(scope, slot)}.${field}`,
            op.source,
            name,
            "The selected command has no matching input.",
            `Supply a ${type} binding.`,
            motionOccurrence(scope, slot),
          ),
        );
      }
    }
  }
}
