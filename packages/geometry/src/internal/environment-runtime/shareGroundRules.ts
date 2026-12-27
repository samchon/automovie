import type { IAutoMovieHeightRule } from "@automovie/interface";

import type { IGroundRule } from "../surface-ground/IGroundRule";
import { prepareGroundRule } from "../surface-ground/prepareGroundRule";

/** Prepare each rule once for the patches of one reading, since all patches of a terrain lie on one. */
export function shareGroundRules(): (rule: IAutoMovieHeightRule) => IGroundRule {
  const known: Map<IAutoMovieHeightRule, IGroundRule> = new Map();
  return (rule) => {
    let ground: IGroundRule | undefined = known.get(rule);
    if (!ground) known.set(rule, (ground = prepareGroundRule(rule)));
    return ground;
  };
}
