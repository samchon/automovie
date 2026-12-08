import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IHumanKeyedSupportContact } from "./IHumanKeyedSupportContact";
import type { IPrepareHumanKeyedSupportGoal as IGoal } from "./IPrepareHumanKeyedSupportGoal";
import { prepareHumanKeyedSupportGripCentre as gripCentre } from "./prepareHumanKeyedSupportGripCentre";

/** Use the opening grip pair as the root-placement reference for a transfer. */
export function prepareHumanKeyedSupportOpeningGripCentre(
  contacts: readonly IHumanKeyedSupportContact[],
): IAutoMovieVector3 | undefined {
  if (
    !contacts.some(
      (contact: IHumanKeyedSupportContact): boolean => contact.start > 0,
    ) ||
    !contacts.every(
      (contact: IHumanKeyedSupportContact): boolean =>
        contact.fixed && contact.window.kind === "grip",
    )
  )
    return undefined;
  return gripCentre(
    contacts
      .filter((contact: IHumanKeyedSupportContact): boolean => contact.start === 0)
      .map((contact: IHumanKeyedSupportContact): IGoal => ({
        contact,
        frame: contact.at(0),
      })),
  );
}
