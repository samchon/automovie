import {
  AutoMovieCoreMotionVehicle,
  AutoMovieCoreQuaternion,
} from "@automovie/core";
import type {
  IAutoMovieJoint,
  IAutoMovieJointLimitRange,
  IAutoMovieMotionPose,
  IAutoMovieMotionTrajectory,
  IAutoMovieMotionVehicleDrive,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVehicleTwoWheel,
} from "@automovie/interface";

import { refuseVehicleDrive } from "./refuseVehicleDrive";
import type { VehicleDriveRefusal } from "./VehicleDriveRefusal";
import { CADENCE } from "./driveTwoWheel-operations/CADENCE";
import { prepareContact } from "./driveTwoWheel-operations/prepareContact";
import { prepareLean } from "./driveTwoWheel-operations/prepareLean";
import {
  admitVehicleCoasts,
  admitVehicleForward,
  admitVehicleGears,
  admitVehicleLean,
  admitVehicleRadius,
  admitVehicleSteps,
} from "./vehicleAdmission";
import {
  prepareVehicleChain,
  type IPreparedVehicleChain,
} from "./vehicleChain";
import { VEHICLE_FORWARD, type IVehicleRide } from "./vehicleRide";
import type { IVehicleRollSample } from "./vehicleRoll";
import {
  prepareVehicleWheels,
  type IPreparedVehicleWheels,
} from "./vehicleWheels";

/**
 * A bicycle or a motorcycle on a trajectory: its root leaned into each bend, its
 * fork turned onto the tyres' contact path, its wheels rolling and its crank
 * pedalled as the rider shifts and freewheels.
 */
export function driveTwoWheel<Link extends string>(
  props: IAutoMovieMotionVehicleDrive.IProps<Link>,
  vehicle: IAutoMovieVehicleTwoWheel<Link>,
): IVehicleRide<Link> | VehicleDriveRefusal {
  const trajectory: IAutoMovieMotionTrajectory.IPlan = props.trajectory;
  const errors: IAutoMovieMotionVehicleDrive.IError[] = [
    ...(admitVehicleRadius(vehicle.rear, trajectory)?.errors ?? []),
    ...(admitVehicleLean(vehicle, trajectory)?.errors ?? []),
    ...(admitVehicleSteps(trajectory)?.errors ?? []),
  ];
  if (vehicle.chain !== undefined)
    errors.push(
      ...(admitVehicleGears(vehicle.chain)?.errors ?? []),
      ...(admitVehicleForward(trajectory)?.errors ?? []),
      ...(admitVehicleCoasts(props.coasts ?? [], trajectory)?.errors ?? []),
    );
  if (errors.length > 0) return { success: false, value: null, errors };
  const wheels: IPreparedVehicleWheels<Link> = prepareVehicleWheels(
    props.entity,
    vehicle.wheels,
    vehicle.rear,
    trajectory,
  );
  const lean: (state: IAutoMovieMotionTrajectory.IState) => number =
    wheels.straight ? (): number => 0 : prepareLean(vehicle);
  const steers: boolean = vehicle.fork !== undefined && !wheels.straight;
  if (steers && vehicle.caster === undefined)
    return refuseVehicleDrive("vehicle.caster", vehicle.caster,
      "a steering fork requires its caster angle", "give the caster angle in degrees");
  const forkTurn: ReturnType<typeof AutoMovieCoreMotionVehicle.prepareFork> | null =
    !steers || vehicle.caster === undefined
      ? null
      : AutoMovieCoreMotionVehicle.prepareFork({
          wheelbase: vehicle.wheelbase,
          caster: vehicle.caster,
        });
  const tilt: (degrees: number) => IAutoMovieQuaternion =
    AutoMovieCoreQuaternion.prepareAxisAngle(VEHICLE_FORWARD);
  // The tyres' contact path: the point mass at the centre of mass balances
  // `h φ'' = g sin φ − v² κc cos φ` (Cossalter, Motorcycle Dynamics, 2006,
  // chapter 1), so to follow the lean the trajectory asks, the contacts run on
  // `κc = κ − h φ'' / (v² cos φ)`, `κ` the path's, since `tan φ = v² κ / g`.
  // Entering a bend the lean accelerates, so `κc` turns briefly the other way:
  // the countersteer.
  const contact: ((
    state: IAutoMovieMotionTrajectory.IState,
    leanDegrees: number,
  ) => number) | null = steers ? prepareContact(vehicle) : null;
  // A fork turns no further than its stops.
  const joint: IAutoMovieJoint | undefined = props.entity.rig.bones.find(
    (bone: (typeof props.entity.rig.bones)[number]): boolean =>
      bone.bone === vehicle.fork,
  )?.joint;
  const stops: IAutoMovieJointLimitRange | null =
    joint?.type === "revolute" ? joint.limit : null;
  function steer(degrees: number): number {
    return stops === null
      ? degrees
      : Math.min(stops.max, Math.max(stops.min, degrees));
  }
  const chain:
    | IPreparedVehicleChain<Link>
    | VehicleDriveRefusal
    | null =
    vehicle.chain === undefined
      ? null
      : prepareVehicleChain(
          props.entity,
          vehicle.chain,
          vehicle.wheels,
          wheels,
          props.coasts ?? [],
          trajectory,
          props.cadence ?? CADENCE,
          wheels.straight
            ? (): number => 0
            : (t: number): number => lean(trajectory.at(t)),
        );
  if (chain !== null && "success" in chain) return chain;
  const driven: Link | undefined = vehicle.chain?.driven;
  const rootAt = (
    state: IAutoMovieMotionTrajectory.IState,
  ): IAutoMovieRigidTransform => {
    const degrees: number = lean(state);
    const base: IAutoMovieRigidTransform = {
      position: state.placement.translation,
      rotation: state.placement.rotation,
    };
    return {
      position: base.position,
      rotation: AutoMovieCoreQuaternion.normalize(
        degrees === 0
          ? base.rotation
          : AutoMovieCoreQuaternion.multiply(base.rotation, tilt(-degrees)),
      ),
    };
  };
  return {
    root: (
      state: IAutoMovieMotionTrajectory.IState,
    ): IAutoMovieRigidTransform => rootAt(state),
    // A lean toward the left turns the root's up toward +X: a negative turn
    // about the forward axis by the right-hand rule.
    pose: (
      state: IAutoMovieMotionTrajectory.IState,
      t: number,
    ): IAutoMovieMotionPose<Link> => {
      const degrees: number = lean(state);
      const base: IAutoMovieRigidTransform = {
        position: state.placement.translation,
        rotation: state.placement.rotation,
      };
      const root: IAutoMovieRigidTransform = {
        position: base.position,
        rotation: AutoMovieCoreQuaternion.normalize(
          degrees === 0 ? base.rotation : AutoMovieCoreQuaternion.multiply(
            base.rotation,
            tilt(-degrees),
          ),
        ),
      };
      // The pose's travels are keyed by link, as its contract states them.
      const travels: Partial<Record<Link, number>> = {};
      const sample: IVehicleRollSample | undefined = wheels.sample(
        t,
        state,
      );
      let drivenDistance: number | undefined;
      for (const spin of wheels.spins(sample, driven)) {
        travels[spin.link] = spin.degrees;
        if (spin.distance !== undefined) drivenDistance = spin.distance;
      }
      if (vehicle.fork !== undefined)
        travels[vehicle.fork] = steer(
          forkTurn === null || contact === null
            ? 0
            : forkTurn({ curvature: contact(state, degrees), lean: degrees }),
        );
      if (chain !== null) travels[chain.link] = chain.crank(t, drivenDistance);
      return { root, links: {}, travels };
    },
    cycles: chain === null ? wheels.cycles : [...wheels.cycles, chain.cycle],
    instants: chain === null ? [] : chain.instants,
    analytic: false,
    settles: true,
  };
}
