import type {
  AutoMovieMotionHumanActionKey,
  IAutoMovieMotionHumanStyle,
  IAutoMovieMotionManner,
} from "@automovie/interface";

import { AutoMovieMotionHumanStyle } from "../../../primitives/human/perform/AutoMovieMotionHumanStyle";
import type { IEffortParams } from "./IEffortParams";
import type { IMannerParams } from "./IMannerParams";
import { preferred as humanPerformanceStylePreferred } from "./preferred";

/*
 * A performer's persistent style and family skill at one placed action. The
 * style fills only the free controls a family already honours and only where
 * the resolved parameters leave them unset, so a registered row's fixed value
 * and the author's explicit value both win. The family skill replaces the
 * performer's proficiency for that action alone; the subject and action
 * random streams keep the performer's seed, which every skill shares.
 */

/**
 * The resolved parameters with the style's preferences filled in, exactly
 * where `reaches` reports them applied.
 */
export function params(
  family: AutoMovieMotionHumanActionKey,
  resolved: object,
  style: IAutoMovieMotionHumanStyle | undefined,
): object {
  if (style === undefined) return resolved;
  const applied: ReadonlySet<IAutoMovieMotionHumanStyle.Preference> = new Set(
    AutoMovieMotionHumanStyle.reaches(family, resolved, style)
      .filter(
        (reach: IAutoMovieMotionHumanStyle.IReach): boolean =>
          reach.type === "applied",
      )
      .map(
        (
          reach: IAutoMovieMotionHumanStyle.IReach,
        ): IAutoMovieMotionHumanStyle.Preference => reach.preference,
      ),
  );
  if (applied.size === 0) return resolved;
  const gesture: boolean = family === "gesture";
  const own: IAutoMovieMotionManner | undefined = (resolved as IMannerParams)
    .manner;
  const manner: IAutoMovieMotionManner = {
    ...own,
    ...(applied.has("effort") && !gesture
      ? { effort: humanPerformanceStylePreferred(own?.effort, style) }
      : {}),
    ...(applied.has("intensity") ? { intensity: style.intensity } : {}),
    ...(applied.has("pace") ? { pace: style.pace } : {}),
    ...(applied.has("variation") ? { variation: style.variation } : {}),
  };
  const fillsManner: boolean =
    (applied.has("effort") && !gesture) ||
    applied.has("intensity") ||
    applied.has("pace") ||
    applied.has("variation");
  return {
    ...resolved,
    ...(applied.has("armSwing") ? { armSwing: style.armSwing } : {}),
    ...(applied.has("effort") && gesture
      ? {
          effort: humanPerformanceStylePreferred(
            (resolved as IEffortParams).effort,
            style,
          ),
        }
      : {}),
    ...(fillsManner ? { manner } : {}),
  };
}
