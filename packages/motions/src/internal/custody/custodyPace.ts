import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCustody,
  IAutoMovieMotionHumanCustodyPaced,
  IAutoMovieValidation,
} from "@automovie/interface";

import { measureCustodyPace } from "../prop-custody/measureCustodyPace";

/**
 * Read the walking speed a carried load leaves the performer: the speed whose
 * metabolic rate equals the unloaded walk's.
 */
export function custodyPace(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanCustody.IPace,
): IAutoMovieValidation<IAutoMovieMotionHumanCustodyPaced, IAutoMovieMotionError> {
  return measureCustodyPace(context.body.profile.mass, props, context, context.entry.posture.root);
}
