import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanCustody,
  IAutoMovieMotionHumanPutDownPlacement,
} from "@automovie/interface";

import { humanCustodyDemands } from "../prop-custody/humanCustodyDemands";
import { humanCustodyPlacement } from "../prop-custody/humanCustodyPlacement";

/**
 * What setting a prop down later asks of the grip taken now: the grip must
 * let the arm lay the prop at its resting attitude, or align the prop's own
 * socket with the receiving one.
 */
export function custodyDemands(
  ahead: IAutoMovieMotionHumanActionLaw.IAhead,
  props: IAutoMovieMotionHumanCustody.IDemands,
): readonly IAutoMovieMotionHumanActionLaw.IDemand[] {
  const placement: IAutoMovieMotionHumanPutDownPlacement | undefined =
    humanCustodyPlacement(props);
  return placement === undefined
    ? []
    : humanCustodyDemands({ ...ahead, params: placement });
}
