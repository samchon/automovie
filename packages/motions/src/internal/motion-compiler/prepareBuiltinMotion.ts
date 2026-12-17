import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBinding,
} from "@automovie/interface";

import type { IHumanCompositionPlan } from "./composition/IHumanCompositionPlan";

/**
 * Compile a package-owned, immutable template on its first occurrence.
 *
 * The builder captures only fixed laws. Keep caller-owned declarations on
 * the public immediate snapshot path. Discard the builder after lowering,
 * retain the plan for this template and bind every occurrence independently.
 */
export function prepareBuiltinMotion<Phase extends string, Alias extends string = never>(
  compile: () => IHumanCompositionPlan<Phase, Alias>["prepare"],
): IHumanCompositionPlan<Phase, Alias>["prepare"] {
  type Prepare = IHumanCompositionPlan<Phase, Alias>["prepare"];
  let pending: (() => Prepare) | undefined = compile;
  let prepared: Prepare | undefined;
  return function activate(
    context: IAutoMovieMotionHumanActionContext,
    binding?: IAutoMovieMotionHumanBinding<Phase, Alias>,
  ): ReturnType<Prepare> {
    if (prepared === undefined) {
      prepared = pending!();
      pending = undefined;
    }
    return prepared(context, binding);
  };
}
