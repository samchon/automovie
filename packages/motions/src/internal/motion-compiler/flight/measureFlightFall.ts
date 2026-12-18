import type {
  IAutoMovieMotionError,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFlight,
  IAutoMovieResult,
} from "@automovie/interface";

import { prepareFallAt } from "../../flight/prepareFallAt";
import { refuseHumanMotion } from "../../human-refusal-diagnostics/refuseHumanMotion";
import type { IHumanOperationTiming } from "../timing/IHumanOperationTiming";

/**
 * Time a fall from the entered body: the seconds until the feet touch, with
 * the canopy's `opened` and `inflated` and the `touchdown` it publishes.
 *
 * It reads the same path {@link prepareFlightFall} lays, from the posture the
 * action is entered in, and never the instants' seconds.
 *
 * @param path The operation's axis in the authoring tree, for refusals.
 */
export function measureFlightFall(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanFlight.IFall<string>,
  path: string,
): IAutoMovieResult<IHumanOperationTiming, IAutoMovieMotionError, null> {
  if (props.line !== undefined)
    return refuseHumanMotion({
      kind: "parameter",
      axis: `${path}.line`,
      value: undefined,
      reason: "the compiler has no law that times a fall a line stops yet",
      fix: "fall without a line",
    }, context.offset);
  const fall: ReturnType<typeof prepareFallAt> = prepareFallAt(context, props, 0);
  if (!fall.success) return { ...fall, value: null };
  const { measure, inflated } = fall.value.path;
  const events: IAutoMovieMotionEvent[] = [
    ...(props.canopy === undefined ? [] : [{ name: "opened", time: measure.open }]),
    ...(inflated === undefined ? [] : [{ name: "inflated", time: inflated }]),
    { name: "touchdown", time: measure.land },
  ];
  return {
    success: true,
    value: { seconds: measure.land, events, uses: [] },
    ...(fall.warnings === undefined ? {} : { warnings: fall.warnings }),
  };
}
