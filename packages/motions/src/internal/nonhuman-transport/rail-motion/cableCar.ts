import {
  AutoMovieEngineMotionMechanism,
  AutoMovieEngineMotionProfile,
  type IAutoMovieEngineRefusal,
} from "@automovie/engine";
import type {
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionPose,
  IAutoMovieMotionPreparationSuccess,
  IAutoMovieMotionProfile,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import type { AutoMovieMotionRail } from "../../../entity/AutoMovieMotionRail";
import { preparePose } from "./preparePose";
import { tripInstants } from "./tripInstants";
import { tripRange } from "./tripRange";

/**
 * Drive a cable carriage along its authored cable centreline.
 *
 * The guide frame is tangent to the cable. A local mount places the model
 * relative to that frame. The carriage holds at each end and publishes
 * `depart` and `arrive`. The guide frame prescribes attitude throughout.
 *
 * Uses the path constraint based on Jolt `7f019b7`,
 * `Jolt/Physics/Constraints/PathConstraint.cpp`.
 *
 * @param props The carriage, cable and guide-point travel in metres.
 * @returns The carriage plan or a `head` refusal for an endpoint outside an
 *   open cable's arc range `[0, path length]`.
 * @throws {Error} When the profile refuses the travel limits.
 */
export function cableCar<Link extends string>(
  props: AutoMovieMotionRail.ICableCar<Link>,
):
  | IAutoMovieMotionPreparationSuccess<IAutoMovieMotionEntityPlan<Link>>
  | IAutoMovieEngineRefusal<"head"> {
  const refused: IAutoMovieEngineRefusal<"head"> | null = tripRange(props, 0);
  if (refused !== null) return refused;
  const { entity, mount, path, run } = props;
  const motion: IAutoMovieMotionProfile.IPlan =
    AutoMovieEngineMotionProfile.prepare({ ...run, type: "jerk-limited" });
  const place = preparePose<Link>(mount);
  const along: (distance: number) => IAutoMovieRigidTransform =
    AutoMovieEngineMotionMechanism.prepareAlong({ path, ratio: 1 });
  const { start, end, at } = motion;
  return {
    success: true,
    value: {
      entity,
      start,
      end,
      instants: tripInstants(start, end),
      cycles: [],
      rate: (): null => null,
      pose: (t: number): IAutoMovieMotionPose<Link> =>
        place(along(at(t).value)),
    },
  };
}
