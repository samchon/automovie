import type {
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionFrameSample,
  IAutoMovieMotionPose,
  IAutoMovieMotionTrajectory,
  IAutoMovieMotionVehicleDrive,
  IAutoMovieMotionVehicleDriveFailure,
} from "@automovie/interface";

import { driveAckermann } from "./internal/driveAckermann";
import { driveDifferential } from "./internal/driveDifferential";
import { driveHull } from "./internal/driveHull";
import { driveTwoWheel } from "./internal/driveTwoWheel";
import { vehicleAdmission } from "./internal/vehicleAdmission";
import { vehicleRide } from "./internal/vehicleRide";
import { vehicleRoles } from "./internal/vehicleRoles";
import { vehicleTow } from "./internal/vehicleTow";

/**
 * Vehicle laws: a car, a wheelchair, a bicycle, a motorcycle or a boat driven,
 * wheeled, ridden or rowed along a trajectory, as its entity's pose over film
 * seconds.
 *
 * Each law reads the vehicle's entity, its kinematic sheet
 * (`IAutoMovieVehicle`) and a planned trajectory
 * (`AutoMovieEngineMotionTrajectoryPlanner.plan`), and composes the engine's closed forms;
 * nothing is stepped. The root follows the trajectory and is leaned
 * (`AutoMovieEngineMotionVehicle.lean`), sprung
 * (`AutoMovieEngineMotionSuspension`) or fitted on its surface
 * (`AutoMovieEngineMotionGroundFit`) as the sheet says. The steering column is
 * the bicycle model's Ackermann angle times the steering ratio
 * (`AutoMovieEngineMotionVehicle.ackermann`), each road wheel spins by its own
 * path length over its radius, a fork turns by its caster-corrected kinematic
 * steer, a crank by the driven wheel's roll over the gear's development, and
 * oars sweep World Rowing's stroke cycle. The plan publishes each wheel's spin,
 * the crank and the stroke as cycles, and adds the crank's top dead centres and
 * the oars' catches to the trajectory's instants, so the people driving, riding and
 * rowing phase-lock to them. A towed cart, wagon or trailer is not driven but
 * trailed behind the entity that draws it (`tow`), the one law that integrates:
 * behind a leader on any path its drawbar's tractrix has no closed form.
 */
export namespace AutoMovieMotionVehicle {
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
   *   points no plane carries.
   */
  export function drive<Link extends string>(
    props: IAutoMovieMotionVehicleDrive.IProps<Link>,
  ): IAutoMovieMotionVehicleDrive.IResult<Link> {
    const ride: vehicleRide.IRide<Link> | IAutoMovieMotionVehicleDriveFailure =
      prepare(props);
    if ("success" in ride) return ride;
    const trajectory: IAutoMovieMotionTrajectory.IPlan = props.trajectory;
    const instants: IAutoMovieMotionEntityPlan.IInstant[] = [
      ...trajectory.instants.map(
        (
          instant: IAutoMovieMotionTrajectory.IPlanInstant,
        ): IAutoMovieMotionEntityPlan.IInstant => ({
          name: instant.label,
          seconds: instant.seconds,
        }),
      ),
      ...ride.instants,
    ].sort(
      (
        a: IAutoMovieMotionEntityPlan.IInstant,
        b: IAutoMovieMotionEntityPlan.IInstant,
      ): number => a.seconds - b.seconds,
    );
    return {
      success: true,
      plan: {
        entity: props.entity,
        from: trajectory.knots[0]!,
        to: ride.settles ? trajectory.knots.at(-1)! : Infinity,
        pose: (seconds: number): IAutoMovieMotionPose<Link> =>
          ride.pose(trajectory.at(seconds), seconds),
        rate: (seconds: number): IAutoMovieMotionFrameSample | null =>
          ride.analytic ? vehicleRide.rate(trajectory.at(seconds)) : null,
        cycles: ride.cycles,
        instants,
      },
    };
  }

  /**
   * Trail a towed vehicle behind the entity that draws it: a cart behind a
   * horse, a trailer behind a car, a limber behind a gun team.
   *
   * The coupling stays on the leader's `site` and every axle rolls without
   * sideways slip, so the drawbar swings toward the site's path as a tractrix
   * (the engine's closed form on a straight or an arc,
   * `AutoMovieEngineMotionVehicle.tow`), integrated behind a leader on any
   * path. A two-wheeled cart pitches about its axle to keep the coupling on a
   * site that rises or falls; a four-wheeled wagon's front axle turns on its
   * pivot with the drawbar, and a drawbar hinge, when the sheet names one,
   * takes up the site's height. Each wheel spins by its own path over its
   * radius. The vehicle starts straight behind the leader at `from` and holds
   * its last pose after `to`; the ground under it is the height of the leader's
   * root origin.
   *
   * @example
   *   const result = AutoMovieMotionVehicle.tow({
   *     entity: AutoMovieEngineEntity.fromModel(cart),
   *     vehicle: AutoMovieArchetypeCart.towed(cart),
   *     leader: AutoMovieEngineEntity.reader(horsePlan),
   *     site: "hitch",
   *     from: 0,
   *     to: 12,
   *   });
   *   if (result.success) result.plan.pose(6);
   *
   * @param props The towed entity, its sheet, the leader, its site and the
   *   window.
   * @returns The towed vehicle's plan, or the first refusal: a sheet link the
   *   rig lacks or of the wrong joint type; a window that ends before it
   *   begins; a coupling not ahead of its axle or a front pivot not ahead of
   *   the rear axle; a site higher or lower above the ground than the drawbar
   *   reaches; or a path that turns the front axle past its lock.
   */
  export function tow<Link extends string>(
    props: IAutoMovieMotionVehicleDrive.ITowProps<Link>,
  ): IAutoMovieMotionVehicleDrive.IResult<Link> {
    return vehicleTow(props);
  }
}

/*
 * Admit a ride's links and prepare its variant.
 */
function prepare<Link extends string>(
  props: IAutoMovieMotionVehicleDrive.IProps<Link>,
): vehicleRide.IRide<Link> | IAutoMovieMotionVehicleDriveFailure {
  const linked: IAutoMovieMotionVehicleDriveFailure | null =
    vehicleAdmission.links(props.entity, vehicleRoles(props.vehicle));
  if (linked !== null) return linked;
  switch (props.vehicle.type) {
    case "ackermann":
      return driveAckermann(props, props.vehicle);
    case "differential":
      return driveDifferential(props, props.vehicle);
    case "two-wheel":
      return driveTwoWheel(props, props.vehicle);
    case "tracked":
      throw new Error("A tracked vehicle is not implemented");
    case "hull":
      return driveHull(props, props.vehicle);
  }
}
