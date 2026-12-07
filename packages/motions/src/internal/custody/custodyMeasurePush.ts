import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanCustody,
  IAutoMovieMotionHumanCustodyPushed,
  IAutoMovieMotionHumanMeasureFailure,
} from "@automovie/interface";

import { measureCustodyPush } from "../prop-custody/measureCustodyPush";

/**
 * Estimate handle force, trunk lean and walking speed on level ground.
 */
export function custodyMeasurePush(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanCustody.IMeasurePush,
):
  | IAutoMovieMotionHumanCustodyPushed
  | IAutoMovieMotionHumanMeasureFailure {
  const measured: ReturnType<typeof measureCustodyPush> = measureCustodyPush(
    context,
    props,
  );
  return measured.success ? measured.effort : measured;
}
