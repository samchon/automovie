import type { IAutoMovieMotionHumanSupport } from "@automovie/interface";

import type { ISupportContactPlaced } from "../support-contacts/ISupportContactPlaced";
import type { ISupportPlanKey } from "../support-contacts/ISupportPlanKey";
import type { ISupportPlanSpan as ISpan } from "./ISupportPlanSpan";

/**
 * Whether a hand lies on something at either of an interval's keys.
 */
export function supportPlanLays(
  { a, b }: ISpan,
  hand: IAutoMovieMotionHumanSupport.Part,
): boolean {
  return [a, b].some((key: ISupportPlanKey): boolean =>
    key.contacts.some(
      (contact: ISupportContactPlaced): boolean => contact.part === hand,
    ),
  );
}
