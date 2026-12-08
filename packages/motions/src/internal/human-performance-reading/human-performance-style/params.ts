import type {
  AutoMovieMotionHumanActionKey,
  IAutoMovieMotionHumanStyle,
} from "@automovie/interface";

import type { IEffortParams } from "./IEffortParams";
import { preferred as humanPerformanceStylePreferred } from "./preferred";
import { reachArmSwing as humanPerformanceStyleReachArmSwing } from "./reachArmSwing";
import { reachEffort as humanPerformanceStyleReachEffort } from "./reachEffort";

/*
 * A performer's persistent style and family skill at one placed action. The
 * style fills only the free controls a family already honours and only where
 * the resolved parameters leave them unset, so a registered row's fixed value
 * and the author's explicit value both win. The family skill replaces the
 * performer's proficiency for that action alone; the subject and action
 * random streams keep the performer's seed, which every skill shares.
 */

/**
 * The resolved parameters with the style's preferences filled in.
 */
export function params(
  family: AutoMovieMotionHumanActionKey,
  resolved: object,
  style: IAutoMovieMotionHumanStyle | undefined,
): object {
  if (style === undefined) return resolved;
  const swings: boolean =
    humanPerformanceStyleReachArmSwing(family, resolved, style)?.type === "applied";
  const moves: boolean =
    humanPerformanceStyleReachEffort(family, resolved, style)?.type === "applied";
  if (!swings && !moves) return resolved;
  return {
    ...resolved,
    ...(swings ? { armSwing: style.armSwing } : {}),
    ...(moves
      ? { effort: humanPerformanceStylePreferred((resolved as IEffortParams).effort, style) }
      : {}),
  };
}
