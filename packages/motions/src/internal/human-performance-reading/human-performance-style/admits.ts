import type {
  AutoMovieMotionHumanActionKey,
  AutoMovieMotionHumanActionName,
} from "@automovie/interface";

import { HUMAN_STYLE_MANNER } from "./HUMAN_STYLE_MANNER";
import type { MannerPreference } from "./MannerPreference";

/**
 * Whether an action's `manner` admits a style member; a name outside the
 * vocabulary admits none.
 */
export function admits(
  family: AutoMovieMotionHumanActionKey,
  member: MannerPreference,
): boolean {
  if (!Object.hasOwn(HUMAN_STYLE_MANNER, family)) return false;
  const members: readonly MannerPreference[] =
    HUMAN_STYLE_MANNER[family as AutoMovieMotionHumanActionName];
  return members.includes(member);
}
