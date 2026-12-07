import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCustody,
  IAutoMovieMotionHumanCustodyPaced,
  IAutoMovieMotionHumanMeasureFailure,
} from "@automovie/interface";

import { measureCustodyPace } from "../prop-custody/measureCustodyPace";

/**
 * Read the walking speed a carried load leaves the performer: the speed whose
 * metabolic rate equals the unloaded walk's.
 */
export function custodyPace(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanCustody.IPace,
):
  | IAutoMovieMotionHumanCustodyPaced
  | IAutoMovieMotionHumanMeasureFailure {
  return measureCustodyPace(context.body.profile.mass, props);
}
