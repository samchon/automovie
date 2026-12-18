import type {
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionPose,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { IRailResult } from "./IRailResult";
import type { IRailTram } from "./IRailTram";
import { train } from "./train";

/**
 * Run a single tram car between two positions along its track.
 *
 * @throws {Error} When the profile refuses the travel limits.
 */
export function tram<Link extends string>(
  props: IRailTram<Link>,
): IRailResult<IAutoMovieMotionEntityPlan<Link>> {
  const { car, path, run } = props;
  const result = train({ path, run, cars: [car] });
  if (!result.success) return result;
  const { start, end, at, instants } = result.value;
  return {
    success: true,
    value: {
      entity: car.entity,
      start,
      end,
      instants,
      cycles: [],
      rate: (): null => null,
      pose: (t: number): IAutoMovieMotionPose<Link> => at(t)[0]!,
      root: (t: number): IAutoMovieRigidTransform => at(t)[0]!.root,
    },
  };
}
