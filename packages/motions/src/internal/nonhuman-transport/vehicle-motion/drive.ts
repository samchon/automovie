import type {
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionFrameSample,
  IAutoMovieMotionPose,
  IAutoMovieMotionTrajectory,
  IAutoMovieMotionVehicleDrive,
  IAutoMovieMotionVehicleDriveFailure,
} from "@automovie/interface";
import { driveAckermann } from "../driveAckermann";
import { driveDifferential } from "../driveDifferential";
import { driveHull } from "../driveHull";
import { driveTracked } from "../driveTracked";
import { driveTwoWheel } from "../driveTwoWheel";
import { admitVehicleLinks } from "../vehicleAdmission";
import { type IVehicleRide, readVehicleRideRate } from "../vehicleRide";
import { vehicleRoles } from "../vehicleRoles";

/*
 * Admit a ride's links and prepare its variant.
 */
function prepare<Link extends string>(
  props: IAutoMovieMotionVehicleDrive.IProps<Link>,
): IVehicleRide<Link> | IAutoMovieMotionVehicleDriveFailure {
  const linked: IAutoMovieMotionVehicleDriveFailure | null =
    admitVehicleLinks(props.entity, vehicleRoles(props.vehicle));
  if (linked !== null) return linked;
  switch (props.vehicle.type) {
    case "ackermann":
      return driveAckermann(props, props.vehicle);
    case "differential":
      return driveDifferential(props, props.vehicle);
    case "two-wheel":
      return driveTwoWheel(props, props.vehicle);
    case "tracked":
      return driveTracked(props, props.vehicle);
    case "hull":
      return driveHull(props, props.vehicle);
  }
}

/**
 * Plan a vehicle along a trajectory.
 *
 * The plan's window is the trajectory's, from its first knot to its last; a
 * sprung body keeps settling after it, so such a plan ends at infinity. Every
 * value is a pure function of film seconds: the same second reads the same in
 * any order and at any rate.
 *
 * - `ackermann`: the column turns `ratio` times the mean road-wheel angle,
 *   positive to the left and flipped on a reversed stretch; uncoupled steer
 *   links take their own wheel's Ackermann angle, and steer links coupled to
 *   the column are left to their coupling. A surface fits the body on its
 *   four tyre patches and gives each strut the ground's rise into its patch.
 *   Authored slides prepare steering corrections and tyre roll at the wheel
 *   integration grid and the ramp boundaries, interpolating by path distance.
 *   Locking the rear wheels pauses both their joint travel and their cycles.
 *   A pose read samples the surface once for both results. A suspension
 *   pitches, rolls and heaves the body about that placement under the
 *   chassis's acceleration, exact on the trajectory's piecewise-smooth
 *   acceleration. The driver asks for the speed's gain plus the road load
 *   (SAE J1263's coast-down model), so the accelerator stays pressed to hold
 *   a speed, a loss within the road load is a lift-off with both pedals
 *   released, and the brake answers only a loss beyond it; each pedal is
 *   pressed in proportion, full at its pedal's acceleration. Standing still,
 *   each pedal takes its hold.
 * - `differential`: the wheels spin by their own paths about the driven axle's
 *   turn centre.
 * - `tracked`: the trajectory carries the chassis. Each belt rolls by the
 *   advance at its side of the turn. Its shoes follow the closed loop and
 *   its wheels turn by that same belt travel divided by their radius.
 * - `two-wheel`: the root leans by the steady balance `atan(v² κ / g)` with the
 *   tyre's crown correction, toward the turn's inside; the fork turns `atan(L
 *   κ cos φ / cos ε)`, held at its stops, with `κ` the curvature of the
 *   tyres' contact path, `κ − h φ'' / (v² cos φ)`, when the sheet gives the
 *   centre of mass's height `h`: the countersteer that rolls the vehicle into
 *   a bend's lean, finite on a trajectory whose curvature rate is continuous (a
 *   Bloss easement). A chain drive's crank turns 360 degrees per development
 *   of the driven wheel's roll in the gear whose cadence lies nearest the
 *   rider's preferred cadence; it stands still through the coasts and through
 *   any corner leaned at or past the pedal's strike angle, which the rider
 *   enters with the outside pedal down (road cycling cornering technique:
 *   coast through the bend outside pedal down, resume on the exit; Cycling
 *   Weekly, Bike handling techniques: cornering,
 *   https://cyclingweekly.com/fitness/training/bike-handling-techniques-improve-cornering-148960).
 * - `hull`: a surface floats the hull on its sample points; oars sweep from the
 *   catch to the finish through the drive and back through the recovery, the
 *   drive taking the rhythm's share of a stroke at the stroke rate `60 v /
 *   stroke`, each end eased on the minimum-jerk share. The blade enters over
 *   the catch slip, is held covered at its working depth through the drive
 *   and leaves over the release slip (Rowing Canada, Canadian Rowing Model
 *   Technique, 2020,
 *   https://rowingcanada.org/uploads/2020/11/Canadian-Rowing-Model-Technique_FINAL.pdf:
 *   hold the blade's depth until the extraction); through the recovery it
 *   rises clear of the water, travels feathered when its oars feather, and
 *   comes back square to the surface for the next catch. Excluded: the hull's
 *   surge within a stroke, its speed rising through the drive and falling
 *   through the recovery; no cited fixed-seat data gives its size, so the
 *   hull runs the trajectory's speed.
 *
 * @param props The entity, its sheet, the trajectory, the surface, the coasts and
 *   the rider's cadence.
 * @returns The plan, or the first refusal: a sheet link the rig lacks or of
 *   the wrong joint type; a bend tighter than the lock, than the root's
 *   distance to its axle, or than the lean limit allows at its speed; a
 *   curvature step taken at speed under a steered or leaning vehicle; a
 *   reversed stretch under a chain drive; a chain with no gear or a tooth
 *   count that is not a positive integer; a coast out of order or off the
 *   trajectory; a body the suspension's oscillator does not admit; or support
 *   points no plane carries; or a tracked belt whose loop, shoe joints or
 *   wheel axes cannot express the prepared belt motion.
 */
export function drive<Link extends string>(
  props: IAutoMovieMotionVehicleDrive.IProps<Link>,
): IAutoMovieMotionVehicleDrive.IResult<Link> {
  const ride: IVehicleRide<Link> | IAutoMovieMotionVehicleDriveFailure =
    prepare(props);
  if ("success" in ride) return ride;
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
    plan: {
      entity: props.entity,
      start: trajectory.knots[0]!,
      end: ride.settles ? trajectory.knots.at(-1)! : Infinity,
      pose: (t: number): IAutoMovieMotionPose<Link> =>
        ride.pose(trajectory.at(t), t),
      rate: ride.analytic
        ? (t: number): IAutoMovieMotionFrameSample | null =>
            readVehicleRideRate(trajectory.at(t))
        : (): null => null,
      cycles: ride.cycles,
      instants,
    },
  };
}
