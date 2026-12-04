import type { IAutoMovieMotionEntityPlan, IAutoMovieMotionProp } from "@automovie/interface";
import { AutoMovieMotionProp } from "../../../entity/AutoMovieMotionProp";
import type { AutoMovieMotionMachine } from "../../../entity/AutoMovieMotionMachine";

/**
 * Step a clock's hands through their geared relation.
 *
 * Use a continuous motor gear and let the rig's ratio couplings turn the
 * hands. Each step begins at the previous step's final angle. The gears
 * hold between steps. `tick1`, `tick2`, and so on mark the settled steps.
 *
 * @param props The placed clock, its drive gear and the timed angular steps.
 * @returns The clock plan or the first articulation refusal.
 * @throws {Error} When a step's end does not follow its start.
 */
export function clock<Link extends string>(
  props: AutoMovieMotionMachine.IClock<Link>,
): IAutoMovieMotionProp.ISuccess<Link> | IAutoMovieMotionProp.IFailure {
  const { entity, placement, motor, ticks } = props;
  const result:
    | IAutoMovieMotionProp.ISuccess<Link>
    | IAutoMovieMotionProp.IFailure = AutoMovieMotionProp.articulate({
      entity,
      placement,
      tracks: ticks.map(
        (tick: AutoMovieMotionMachine.ITick): IAutoMovieMotionProp.ITrack<Link> => ({
          link: motor,
          profile: { ...tick, type: "minimum-jerk" },
        }),
      ),
    });
  if (!result.success) return result;
  return {
    success: true,
    plan: {
      ...result.plan,
      instants: ticks.map(
        (tick: AutoMovieMotionMachine.ITick, index: number): IAutoMovieMotionEntityPlan.IInstant => ({
          name: `tick${index + 1}`,
          time: tick.end,
        }),
      ),
    },
  };
}
