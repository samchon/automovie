import type {
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionPose,
  IAutoMovieMotionPreparationSuccess,
} from "@automovie/interface";
import type { AutoMovieMotionRail } from "../../../entity/AutoMovieMotionRail";
import { train } from "./train";

/**
 * Run a single tram car between two positions along its track.
 *
 * The car follows its leading and trailing track points with the same
 * reference-frame convention and track limits as `train`. `depart` and
 * `arrive` can cue doors or boarding against the returned entity plan.
 *
 * @param props The tram, its track and the leading point's travel in metres.
 * @returns The tram plan or the train command's refusal for its one car.
 * @throws {Error} When the profile refuses the travel limits.
 */
export function tram<Link extends string>(
  props: AutoMovieMotionRail.ITram<Link>,
):
  | IAutoMovieMotionPreparationSuccess<IAutoMovieMotionEntityPlan<Link>>
  | AutoMovieMotionRail.IRailRefusal {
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
    },
  };
}
