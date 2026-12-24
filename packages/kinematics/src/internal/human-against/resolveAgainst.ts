import type {
  IAutoMovieRigidTransform as Frame,
  IAutoMovieCompilerFinding,
  IAutoMovieResult,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieMotionFrameTarget as Target,
} from "@automovie/interface";

import type { IGoalContext } from "../human-goals/IGoalContext";
import type { IStrikeLocator } from "../human-strike/IStrikeLocator";
import { prepareAgainst } from "./prepareAgainst";

export { prepareAgainst } from "./prepareAgainst";

export function resolveAgainst(
  context: IGoalContext,
  target: Extract<Target, { type: "against" }>,
  instant: Reader.IInstant,
  owner: Reader.ISubject,
  locators: readonly IStrikeLocator[],
): IAutoMovieResult<Frame, IAutoMovieCompilerFinding, null> {
  const binding = prepareAgainst(context, target, owner.id, locators);
  return binding.success ? binding.value(instant, owner) : binding;
}
