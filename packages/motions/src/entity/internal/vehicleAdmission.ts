import {
  AutoMovieEngineGravity,
  AutoMovieEngineKeyframeSearch,
  AutoMovieEngineMotionVehicle,
} from "@automovie/engine";
import type {
  IAutoMovieEntity,
  IAutoMovieMotionTrajectory,
  IAutoMovieMotionVehicleDrive,
  IAutoMovieMotionVehicleDriveFailure,
  IAutoMovieVehicle,
  IAutoMovieVehicleAckermann,
  IAutoMovieVehicleTwoWheel,
} from "@automovie/interface";

/*
 * The refusals a vehicle's ride owes before it is planned, each in the
 * trajectory's failure shape so an author fixes a ride and a trajectory the same way.
 */
export namespace vehicleAdmission {
  /*
   * The first link the sheet names that the rig lacks, or that names a joint
   * of the wrong type for its role.
   */
  export function links<Link extends string>(
    entity: IAutoMovieEntity<Link>,
    roles: readonly IRole<Link>[],
  ): IAutoMovieMotionVehicleDriveFailure | null {
    for (const role of roles) {
      const type: string | undefined = entity.rig.bones.find(
        (bone: IAutoMovieEntity<Link>["rig"]["bones"][number]): boolean =>
          bone.bone === role.link,
      )?.joint.type;
      if (type !== undefined && role.types.includes(type)) continue;
      return {
        success: false,
        axis: role.field,
        value: 0,
        feasible: null,
        reason:
          type === undefined
            ? `the vehicle's rig has no link ${role.link}`
            : `the link ${role.link} is a ${type} joint, not ${role.types.join(" or ")}`,
        fix: `name a ${role.types.join(" or ")} link of the vehicle's rig`,
      };
    }
    return null;
  }

  /*
   * A bend tighter than an Ackermann vehicle's lock. The least trajectory radius
   * at lock is closed form: the bicycle model's wheel at `lock / ratio`
   * degrees turns the rear axle on `wheelbase / tan`, and the root `rear`
   * ahead of it on the hypotenuse.
   */
  export function lock(
    vehicle: IAutoMovieVehicleAckermann,
    trajectory: IAutoMovieMotionTrajectory.IPlan,
  ): IAutoMovieMotionVehicleDriveFailure | null {
    const most: number = (vehicle.lock / vehicle.ratio) * RADIANS;
    const least: number = Math.hypot(
      vehicle.wheelbase / Math.tan(most),
      vehicle.rear,
    );
    for (const bend of trajectory.bends)
      if (bend.radius < least)
        return {
          success: false,
          axis: bend.radiusField,
          value: bend.radius,
          feasible: { type: "range", minimum: least, maximum: null, unit: "m" },
          reason: `a ${bend.radius} m bend at ${bend.seconds} s needs more steering than the ${vehicle.lock} degree lock gives`,
          fix: "widen the bend to at least the least radius",
        };
    return null;
  }

  /*
   * A bend tighter than the root's distance to the axle the turn centre lies
   * on, which no turn centre on that axle's line gives.
   */
  export function radius(
    rear: number,
    trajectory: IAutoMovieMotionTrajectory.IPlan,
  ): IAutoMovieMotionVehicleDriveFailure | null {
    for (const bend of trajectory.bends)
      if (bend.radius < rear)
        return {
          success: false,
          axis: bend.radiusField,
          value: bend.radius,
          feasible: { type: "range", minimum: rear, maximum: null, unit: "m" },
          reason: `a ${bend.radius} m bend at ${bend.seconds} s is tighter than the ${rear} m from the vehicle's root to its axle`,
          fix: "widen the bend",
        };
    return null;
  }

  /*
   * A bend whose steady lean at the fastest it is taken exceeds a
   * single-track vehicle's limit. The feasible radius or speed is the one at
   * which the lean reaches the limit: for a knife-edge tyre `v² / (g tan φ)`;
   * with a tyre's crown the ideal lean `φ₀` that the crown correction brings
   * to the limit is found first by bisection, its function being increasing.
   */
  export function lean(
    vehicle: IAutoMovieVehicleTwoWheel,
    trajectory: IAutoMovieMotionTrajectory.IPlan,
  ): IAutoMovieMotionVehicleDriveFailure | null {
    const tangent: number = Math.tan(ideal(vehicle) * RADIANS);
    const g: number = AutoMovieEngineGravity.STANDARD;
    for (const bend of trajectory.bends) {
      const leaned: number = Math.abs(
        AutoMovieEngineMotionVehicle.lean({
          speed: bend.speed,
          curvature: 1 / bend.radius,
          ...(vehicle.tyre === undefined ? {} : { tyre: vehicle.tyre }),
        }),
      );
      if (leaned <= vehicle.lean) continue;
      // At the cruising speed the bend is what an author widens; at a mark or
      // a timed sample, the speed is what they lower.
      if (bend.speedField === "trajectory.cruise")
        return {
          success: false,
          axis: bend.radiusField,
          value: bend.radius,
          feasible: {
            type: "range",
            minimum: (bend.speed * bend.speed) / (g * tangent),
            maximum: null,
            unit: "m",
          },
          reason: `a ${bend.radius} m bend at ${bend.speed} m/s leans the vehicle ${leaned} degrees, past its ${vehicle.lean}`,
          fix: "widen the bend or lower the cruising speed",
        };
      return {
        success: false,
        axis: bend.speedField,
        value: bend.speed,
        feasible: {
          type: "range",
          minimum: 0,
          maximum: Math.sqrt(g * tangent * bend.radius),
          unit: "m/s",
        },
        reason: `a ${bend.radius} m bend at ${bend.speed} m/s at ${bend.seconds} s leans the vehicle ${leaned} degrees, past its ${vehicle.lean}`,
        fix: "lower the speed there or widen the bend",
      };
    }
    return null;
  }

  /*
   * A curvature step taken at speed: the steering, fork and lean would jump
   * at an instant, which no driver or rider does (G12). A step at rest is a
   * standing turn of the wheel and passes.
   */
  export function steps(
    trajectory: IAutoMovieMotionTrajectory.IPlan,
  ): IAutoMovieMotionVehicleDriveFailure | null {
    for (const step of trajectory.steps)
      if (step.speed > 0)
        return {
          success: false,
          axis: step.field,
          value: step.after - step.before,
          feasible: { type: "range", minimum: 0, maximum: 0, unit: "1/m" },
          reason: `the trajectory's curvature steps from ${step.before} to ${step.after} 1/m at ${step.seconds} s at ${step.speed} m/s, so the steering would jump`,
          fix: "join the legs by a clothoid leg, or give the trajectory a transition length",
        };
    return null;
  }

  /*
   * A reversed stretch under a chain drive: a bicycle freewheels backward, so
   * its crank would not turn with it. The stretch is found at each knot
   * interval's middle, where the state is smooth.
   */
  export function forward(
    trajectory: IAutoMovieMotionTrajectory.IPlan,
  ): IAutoMovieMotionVehicleDriveFailure | null {
    const axis: (distance: number) => string = prepareField(trajectory);
    for (let i: number = 1; i < trajectory.knots.length; ++i) {
      const middle: number = (trajectory.knots[i - 1]! + trajectory.knots[i]!) / 2;
      const state: IAutoMovieMotionTrajectory.IState = trajectory.at(middle);
      if (state.reverse && state.speed > 0)
        return {
          success: false,
          axis: axis(state.distance),
          value: 1,
          feasible: null,
          reason:
            "a chain-driven vehicle freewheels backward, so its crank does not turn with a reversed stretch",
          fix: "ride the stretch forward, or wheel the vehicle by hand",
        };
    }
    return null;
  }

  /*
   * A chain with no gear, or a tooth count that is not a positive integer.
   */
  export function gears(
    chain: IAutoMovieVehicle.IChain,
  ): IAutoMovieMotionVehicleDriveFailure | null {
    if (chain.gears.length === 0)
      return {
        success: false,
        axis: "vehicle.chain.gears",
        value: 0,
        feasible: { type: "range", minimum: 1, maximum: null, unit: "" },
        reason: "a chain drive has at least one gear",
        fix: "give the chainring and sprocket of each gear the rider may select",
      };
    for (const [i, gear] of chain.gears.entries())
      for (const field of ["chainring", "sprocket"] as const)
        if (!Number.isInteger(gear[field]) || gear[field] <= 0)
          return {
            success: false,
            axis: `vehicle.chain.gears[${i}].${field}`,
            value: gear[field],
            feasible: { type: "range", minimum: 1, maximum: null, unit: "" },
            reason: `a ${field} has a whole positive number of teeth, not ${gear[field]}`,
            fix: "give whole positive tooth counts",
          };
    return null;
  }

  /*
   * Coasts out of trajectory order, overlapping, empty or past the trajectory's end.
   */
  export function coasts(
    coasts: readonly IAutoMovieMotionVehicleDrive.ICoast[],
    trajectory: IAutoMovieMotionTrajectory.IPlan,
  ): IAutoMovieMotionVehicleDriveFailure | null {
    for (let i: number = 0; i < coasts.length; ++i) {
      const coast: IAutoMovieMotionVehicleDrive.ICoast = coasts[i]!;
      const previous: number = i === 0 ? 0 : coasts[i - 1]!.to;
      if (
        coast.from >= previous &&
        coast.to > coast.from &&
        coast.to <= trajectory.length
      )
        continue;
      return {
        success: false,
        axis: `coasts[${i}]`,
        value: coast.from,
        feasible: {
          type: "range",
          minimum: previous,
          maximum: trajectory.length,
          unit: "m",
        },
        reason:
          "each coast must lie on the trajectory after the one before it, with its end after its start",
        fix: "give increasing, non-overlapping coasts within the trajectory's length",
      };
    }
    return null;
  }

  /* A link the sheet names, the field that names it and the joints it may be. */
  export interface IRole<Link extends string> {
    link: Link;
    field: string;
    types: readonly string[];
  }
}

/*
 * Radians per degree.
 */
const RADIANS: number = Math.PI / 180;

/*
 * The ideal (knife-edge) lean whose crown-corrected lean is the vehicle's
 * limit, degrees: the limit itself without a tyre.
 */
function ideal(vehicle: IAutoMovieVehicleTwoWheel): number {
  const tyre: IAutoMovieVehicleTwoWheel["tyre"] = vehicle.tyre;
  if (tyre === undefined) return vehicle.lean;
  const ratio: number = tyre.crown / (tyre.height - tyre.crown);
  let low: number = 0;
  let high: number = vehicle.lean * RADIANS;
  const goal: number = high;
  for (let step: number = 0; step < 1100; ++step) {
    const middle: number = low + (high - low) / 2;
    if (middle === low || middle === high) break;
    if (middle + Math.asin(ratio * Math.sin(middle)) < goal) low = middle;
    else high = middle;
  }
  return low / RADIANS;
}

/*
 * The trajectory field a distance falls on: the leg whose span holds it, or the
 * samples of a timed trajectory.
 */
function prepareField(
  trajectory: IAutoMovieMotionTrajectory.IPlan,
): (distance: number) => string {
  if (trajectory.profile === null)
    return (): string => "trajectory.samples";
  const spansBy: (distance: number) => number =
    AutoMovieEngineKeyframeSearch.prepareFirstAfter(
      trajectory.legSpans.length,
      (at: number): number => trajectory.legSpans[at]!.from,
    );
  return (distance: number): string => {
    const index: number = Math.max(0, spansBy(distance) - 1);
    return `trajectory.legs[${index}].reverse`;
  };
}
