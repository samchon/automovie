import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCustody,
  IAutoMovieMotionHumanCustodyPushed,
} from "@automovie/interface";

import { measureCustodyPush } from "../prop-custody/measureCustodyPush";

/**
 * Estimate handle force, trunk lean and walking speed on level ground.
 */
export function custodyMeasurePush(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanCustody.IMeasurePush,
): IAutoMovieMotionError.IResult<IAutoMovieMotionHumanCustodyPushed> {
  const measured: ReturnType<typeof measureCustodyPush> = measureCustodyPush(
    context,
    props,
  );
  return measured.success ? { success: true, value: measured.value.effort } : measured;
}
