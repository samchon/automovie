import type { IHumanCompositionPlan } from "./composition/IHumanCompositionPlan";

/**
 * Compile a package-owned, immutable template where its module holds it.
 *
 * The builder captures only fixed laws. The module constant that receives the
 * plan is its one owner; every occurrence binds it independently.
 */
export function prepareBuiltinMotion<Phase extends string, Alias extends string = never>(
  compile: () => IHumanCompositionPlan<Phase, Alias>["prepare"],
): IHumanCompositionPlan<Phase, Alias>["prepare"] {
  return compile();
}
