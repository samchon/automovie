import type { IAutoMovieEngineMotionPlan } from "@automovie/engine";
import type {
  IAutoMovieEntity,
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionPose,
  IAutoMovieMotionPreparationSuccess,
} from "@automovie/interface";

/** Bind a prepared root, rates and film-clock cues to an entity at joint rest. */
export function bindEntityRootMotion<Link extends string>(
  entity: IAutoMovieEntity<Link>,
  motion: IAutoMovieEngineMotionPlan,
): IAutoMovieMotionPreparationSuccess<IAutoMovieMotionEntityPlan<Link>> {
  const { start, end, at, instants }: IAutoMovieEngineMotionPlan = motion;
  return {
    success: true,
    value: {
      entity,
      start,
      end,
      cycles: [],
      instants: instants.map(
        ({ label, time }): IAutoMovieMotionEntityPlan.IInstant => ({
          name: label,
          time,
        }),
      ),
      pose: (t: number): IAutoMovieMotionPose<Link> => ({
        root: at(t).transform,
        links: {},
        travels: {},
      }),
      rate: at,
    },
  };
}
