import type {
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionFrameSample,
  IAutoMovieMotionPose,
  IAutoMovieMotionTrajectory,
  IAutoMovieMotionVehicleDrive,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { readVehicleRideRate, type IVehicleRide } from "../vehicleRide";

/** Publish one admitted ride on the trajectory's clock with its native readers. */
export function publishVehicleDrive<Link extends string>(
  props: IAutoMovieMotionVehicleDrive.IProps<Link>,
  ride: IVehicleRide<Link>,
): IAutoMovieMotionVehicleDrive.IResult<Link> {
  const trajectory: IAutoMovieMotionTrajectory.IPlan = props.trajectory;
  const instants: IAutoMovieMotionEntityPlan.IInstant[] = [
    ...trajectory.instants.map(
      (
        instant: IAutoMovieMotionTrajectory.IPlanInstant,
      ): IAutoMovieMotionEntityPlan.IInstant => ({
        name: instant.label,
        time: instant.time,
      }),
    ),
    ...ride.instants,
  ].sort(
    (
      a: IAutoMovieMotionEntityPlan.IInstant,
      b: IAutoMovieMotionEntityPlan.IInstant,
    ): number => a.time - b.time,
  );
  return {
    success: true,
    value: {
      entity: props.entity,
      start: trajectory.knots[0]!,
      end: ride.settles ? trajectory.knots.at(-1)! : Infinity,
      pose: (t: number): IAutoMovieMotionPose<Link> => {
        if (!Number.isFinite(t))
          throw new RangeError(`Vehicle pose time must be finite, got ${t}`);
        return ride.pose(trajectory.at(t), t);
      },
      ...(ride.root !== undefined
        ? {
            root: (t: number): IAutoMovieRigidTransform => {
              if (!Number.isFinite(t))
                throw new RangeError(`Vehicle pose time must be finite, got ${t}`);
              return ride.root!(trajectory.at(t), t);
            },
          }
        : ride.analytic
          ? {
              root: (t: number): IAutoMovieRigidTransform => {
                if (!Number.isFinite(t))
                  throw new RangeError(`Vehicle pose time must be finite, got ${t}`);
                const placement = trajectory.at(t).placement;
                return { position: placement.translation, rotation: placement.rotation };
              },
            }
          : {}),
      rate: ride.analytic
        ? (t: number): IAutoMovieMotionFrameSample | null =>
            readVehicleRideRate(trajectory.at(t))
        : (): null => null,
      cycles: ride.cycles,
      instants,
    },
  };
}
