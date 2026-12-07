import type { IAutoMovieJointPose } from "@automovie/interface";

import type { IClinicalAxis as IPrepareClinicalAxisClinicalAxis } from "../hinged-arm-fit/prepare-clinical-axis/IClinicalAxis";
import type { IJointProjectionClamp } from "./IJointProjectionClamp";

/*
 * A reader of the coordinate's admitted span, clamped to a half turn either
 * way; null where the clamp holds it.
 */
export function prepareSpan(
  { read, moved }: IPrepareClinicalAxisClinicalAxis,
  { props }: IJointProjectionClamp,
): (held: IAutoMovieJointPose) => [number, number] | null {
  return (held: IAutoMovieJointPose): [number, number] | null => {
    const low: number | null = read(props.clamp(moved(held, -1e6)));
    const high: number | null = read(props.clamp(moved(held, 1e6)));
    return low === null || high === null || high - low <= 1e-9
      ? null
      : [Math.max(low, -180), Math.min(high, 180)];
  };
}
