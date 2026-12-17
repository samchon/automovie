import type { AutoMovieMotionHumanActionKey } from "@automovie/interface";

import { HUMAN_STYLE_MANNER } from "./HUMAN_STYLE_MANNER";
import type { IStyleActionParams } from "./IStyleActionParams";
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
  return HUMAN_STYLE_MANNER[family as keyof IStyleActionParams][member] ===
    true;
}
