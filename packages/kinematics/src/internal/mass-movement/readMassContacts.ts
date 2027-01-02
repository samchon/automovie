import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { AutoMovieKinematicsContactReading } from "../../services/AutoMovieKinematicsContactReading";
import type { AutoMovieKinematicsMassMovement } from "../../services/AutoMovieKinematicsMassMovement";
import type { IMovementSource } from "./IMovementSource";
import { prepareContactInputs } from "./prepareContactInputs";
import { preparePhaseContacts } from "./preparePhaseContacts";

/**
 * Turn each relation of a phase between the bodies and something else into a contact.
 *
 * Two sides that do not lie on each other still press as their relation states it, at the place of
 * the borne side. A contact of which nobody knows how it goes stays where it was read. A relation
 * that has no bearing side, or a side without a place, gives none. Each of them is told.
 */
export function readMassContacts(
  props: AutoMovieKinematicsContactReading.IProps,
  lookup?: IMovementSource["lookup"],
): IAutoMovieStagingResult<
  readonly AutoMovieKinematicsMassMovement.IContact[],
  readonly AutoMovieKinematicsMassMovement.IContact[]
> {
  const inputs = prepareContactInputs(props);
  if (lookup) inputs.lookup = lookup;
  return preparePhaseContacts(props, undefined, true, inputs).readAt(props.second, props.side);
}
