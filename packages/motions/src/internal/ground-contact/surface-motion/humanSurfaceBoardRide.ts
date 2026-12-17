import type {
  AutoMovieHumanSide,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieResult,
} from "@automovie/interface";

import { prepareSwungArms } from "../../carrier-support/prepareSwungArms";
import { withContactWarnings } from "../../partner-contact/withContactWarnings";
import { SIDES } from "../../reference-frames/SIDES";
import { admitBoardContacts } from "../../surface-board/admitBoardContacts";
import { prepareSurfaceBoardRide } from "../../surface-board/prepareSurfaceBoardRide";

/**
 * Carry an admitted stance on the moving deck, swinging only the free arms.
 *
 * A gripping arm is laid on its grip by a trajectory that writes it as joints
 * once the ride is prepared, so the swing leaves it to that trajectory.
 */
export function humanSurfaceBoardRide(
  context: Parameters<typeof prepareSurfaceBoardRide>[0],
  board: IAutoMovieMotionHumanPropReader,
): IAutoMovieResult<IAutoMovieMotionHumanActionPlan, IAutoMovieMotionError, null> {
  const contacts: ReturnType<typeof admitBoardContacts> = admitBoardContacts(
    context,
    board,
    SIDES,
  );
  if (!contacts.success) return contacts;
  const ride: ReturnType<typeof prepareSurfaceBoardRide> = prepareSurfaceBoardRide(
    context,
    board,
    SIDES,
  );
  if (!ride.success) return withContactWarnings(ride, contacts);
  const free: readonly AutoMovieHumanSide[] = SIDES.filter(
    (side: AutoMovieHumanSide): boolean => context.params.hands?.[side] === undefined,
  );
  return withContactWarnings(
    { ...ride, value: prepareSwungArms(ride.value, context.body, free) },
    contacts,
  );
}
