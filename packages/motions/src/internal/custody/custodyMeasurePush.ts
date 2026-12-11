import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCustody,
  IAutoMovieMotionHumanCustodyPushed,
  IAutoMovieValidation,
} from "@automovie/interface";

import { measureCustodyPush } from "../prop-custody/measureCustodyPush";

/**
 * Estimate handle force, trunk lean and walking speed on level ground.
 */
export function custodyMeasurePush(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanCustody.IMeasurePush,
): IAutoMovieValidation<IAutoMovieMotionHumanCustodyPushed, IAutoMovieMotionError> {
  const measured: ReturnType<typeof measureCustodyPush> = measureCustodyPush(
    context,
    props,
  );
  return measured.success ? { success: true, data: measured.data.effort } : measured;
}
