import type { IAutoMovieMotionError, IAutoMovieResult } from "@automovie/interface";

import { toHumanMotionError } from "../../human-refusal-diagnostics/toHumanMotionError";
import { shift as humanPhysicsShift } from "../human-physics-2/shift";
import type { IBalanced as IHumanPhysicsBalanced } from "./IBalanced";
import type { ILaw as IHumanPhysicsLaw } from "./ILaw";

/**
 * Admit absent and zero-weight requests on a planner whose contact
 * constraints own all movable parts.
 */
export function fixed(
  params: IHumanPhysicsBalanced,
  reason: string,
  law?: IHumanPhysicsLaw,
): IAutoMovieResult<null, IAutoMovieMotionError> {
  const request = humanPhysicsShift(params, law);
  if (!request.success) return request;
  if (request.value === null || request.value.weight <= 0)
    return { success: true, value: null };
  return {
    success: false,
    value: null,
    errors: [toHumanMotionError({
      kind: "parameter",
      axis: "balance.by",
      value: request.value.by,
      reason,
      fix: "choose a supported balancing part or omit balance",
    })],
  };
}
