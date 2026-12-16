import type { IAutoMovieMotionHumanPartInput } from "@automovie/interface";

import { AutoMovieMotionCompiler } from "../../../../primitives/compiler/AutoMovieMotionCompiler";
import { prepareBuiltinMotion } from "../../../motion-compiler/prepareBuiltinMotion";
import type { CollapseInstant } from "./CollapseInstant";
import type { CollapsePlan } from "./CollapsePlan";

/**
 * Declare one collapse shape: the entered or lying base, the size's uses,
 * the optional sag crouch, then the fold or the bracing arms, each bound in
 * operand order on the live clock.
 */
export function declareCollapse(
  fall: boolean,
  crouched: boolean,
  finish: "poseKeys" | "add" | null,
): CollapsePlan {
  return prepareBuiltinMotion<CollapseInstant>((): CollapsePlan => {
    let index: number = 0;
    function input(
      operation: "lieDown" | "trunkCrouch" | "poseKeys" | "add",
    ): IAutoMovieMotionHumanPartInput {
      return { type: "input", operation, index: index++ };
    }
    return AutoMovieMotionCompiler.human<CollapseInstant>({
      type: "human",
      timing: { type: "prepared", index: 0 },
      base: fall ? input("lieDown") : { type: "entered", props: {} },
      parts: [
        { type: "prepared", index: 0 },
        ...(crouched ? [input("trunkCrouch")] : []),
        ...(finish === null ? [] : [input(finish)]),
      ],
      policy: { decisive: "knees", physical: true },
    });
  });
}
