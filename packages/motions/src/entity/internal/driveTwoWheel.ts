import {
  AutoMovieEngineGravity,
  AutoMovieEngineMotionVehicle,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type {
  IAutoMovieJoint,
  IAutoMovieJointLimitRange,
  IAutoMovieMotionPose,
  IAutoMovieMotionTrajectory,
  IAutoMovieMotionVehicle,
  IAutoMovieMotionVehicleDrive,
  IAutoMovieMotionVehicleDriveFailure,
  IAutoMovieRigidTransform,
  IAutoMovieVehicleTwoWheel,
} from "@automovie/interface";

import { vehicleAdmission } from "./vehicleAdmission";
import { vehicleChain } from "./vehicleChain";
import { vehicleRide } from "./vehicleRide";
import { vehicleWheels } from "./vehicleWheels";

/*
 * A bicycle or a motorcycle on a trajectory: its root leaned into each bend, its
 * fork turned onto the tyres' contact path, its wheels rolling and its crank
 * pedalled as the rider shifts and freewheels.
 */
export function driveTwoWheel<Link extends string>(
  props: IAutoMovieMotionVehicleDrive.IProps<Link>,
  vehicle: IAutoMovieVehicleTwoWheel<Link>,
): vehicleRide.IRide<Link> | IAutoMovieMotionVehicleDriveFailure {
  const trajectory: IAutoMovieMotionTrajectory.IPlan = props.trajectory;
  const refused: IAutoMovieMotionVehicleDriveFailure | null =
    vehicleAdmission.radius(vehicle.rear, trajectory) ??
    vehicleAdmission.lean(vehicle, trajectory) ??
    vehicleAdmission.steps(trajectory) ??
    (vehicle.chain === undefined
      ? null
      : (vehicleAdmission.gears(vehicle.chain) ??
        vehicleAdmission.forward(trajectory) ??
        vehicleAdmission.coasts(props.coasts ?? [], trajectory)));
  if (refused !== null) return refused;
  const wheels: vehicleWheels.IPrepared<Link> = vehicleWheels.prepare(
    props.entity,
    vehicle.wheels,
    vehicle.rear,
    trajectory,
  );
  function lean(state: IAutoMovieMotionTrajectory.IState): number {
    return AutoMovieEngineMotionVehicle.lean({
      speed: state.speed,
      curvature: state.reverse ? -state.curvature : state.curvature,
      ...(vehicle.tyre === undefined ? {} : { tyre: vehicle.tyre }),
    });
  }
  // The tyres' contact path: the point mass at the centre of mass balances
  // `h φ'' = g sin φ − v² κc cos φ` (Cossalter, Motorcycle Dynamics, 2006,
  // chapter 1), so to follow the lean the trajectory asks, the contacts run on
  // `κc = κ − h φ'' / (v² cos φ)`, `κ` the path's, since `tan φ = v² κ / g`.
  // Entering a bend the lean accelerates, so `κc` turns briefly the other way:
  // the countersteer.
  const height: number | undefined = vehicle.height;
  function contact(
    state: IAutoMovieMotionTrajectory.IState,
    leanDegrees: number,
  ): number {
    const sign: number = state.reverse ? -1 : 1;
    const curvature: number = sign * state.curvature;
    if (height === undefined || state.speed === 0) return curvature;
    const phi: number = leanDegrees * RADIANS;
    return (
      curvature -
      (height * roll(state, sign, vehicle.tyre)) /
        (state.speed * state.speed * Math.cos(phi))
    );
  }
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
  const chain: vehicleChain.IPrepared<Link> | null =
    vehicle.chain === undefined
      ? null
      : vehicleChain.prepare(
          props.entity,
          vehicle.chain,
          vehicle.wheels,
          wheels,
          props.coasts ?? [],
          trajectory,
          props.cadence ?? CADENCE,
          (seconds: number): number => lean(trajectory.at(seconds)),
        );
  return {
    // A lean toward the left turns the root's up toward +X: a negative turn
    // about the forward axis by the right-hand rule.
    pose: (
      state: IAutoMovieMotionTrajectory.IState,
      seconds: number,
    ): IAutoMovieMotionPose<Link> => {
      const degrees: number = lean(state);
      const base: IAutoMovieRigidTransform = {
        position: state.placement.translation,
        rotation: state.placement.rotation,
      };
      const root: IAutoMovieRigidTransform = {
        position: base.position,
        rotation: AutoMovieEngineQuaternion.normalize(
          AutoMovieEngineQuaternion.multiply(
            base.rotation,
            AutoMovieEngineQuaternion.fromAxisAngle(
              vehicleRide.FORWARD,
              -degrees,
            ),
          ),
        ),
      };
      const travels: Partial<Record<Link, number>> = wheels.spins(seconds);
      if (vehicle.fork !== undefined)
        travels[vehicle.fork] = steer(
          AutoMovieEngineMotionVehicle.fork({
            wheelbase: vehicle.wheelbase,
            caster: vehicle.caster,
            curvature: contact(state, degrees),
            lean: degrees,
          }),
        );
      if (chain !== null) travels[chain.link] = chain.crank(seconds);
      return { root, links: {}, travels };
    },
    cycles: chain === null ? wheels.cycles : [...wheels.cycles, chain.cycle],
    instants: chain === null ? [] : chain.instants,
    analytic: false,
    settles: true,
  };
}

/*
 * The lean's roll acceleration, radians per second squared, in closed form.
 *
 * The knife-edge lean is `θ = atan(u)`, `u = v² κ / g`. With the trajectory's
 * speed `v`, acceleration `a`, jerk `j`, curvature `κ` and its rates along the
 * path `κs` and `κss`, `u' = (2 v a κ + v³ κs) / g` and `u'' = (2 a² κ + 2 v j
 * κ + 5 v² a κs + v⁴ κss) / g`, so `θ'' = u'' / (1 + u²) − 2 u u'² / (1 +
 * u²)²`. A tyre of crown `t` adds `δ = asin(c sin θ)`, `c = t / (h − t)`
 * (`AutoMovieEngineMotionVehicle.lean`), so `φ'' = θ'' (1 + δθ) + θ'² δθθ`
 * with `δθ = c cos θ / √(1 − c² sin² θ)` and `δθθ = c (c² − 1) sin θ / (1 −
 * c² sin² θ)^(3/2)`. `sign` flips the curvature on a reversed stretch.
 */
function roll(
  state: IAutoMovieMotionTrajectory.IState,
  sign: number,
  tyre: IAutoMovieMotionVehicle.ITyre | undefined,
): number {
  const { speed: v, acceleration: a, jerk: j } = state;
  const k: number = sign * state.curvature;
  const ks: number = sign * state.curvatureRate;
  const kss: number = sign * state.curvatureSecond;
  const g: number = AutoMovieEngineGravity.STANDARD;
  const u: number = (v * v * k) / g;
  const u1: number = (2 * v * a * k + v * v * v * ks) / g;
  const u2: number =
    (2 * a * a * k + 2 * v * j * k + 5 * v * v * a * ks + v * v * v * v * kss) /
    g;
  const w: number = 1 + u * u;
  const theta1: number = u1 / w;
  const theta2: number = u2 / w - (2 * u * u1 * u1) / (w * w);
  if (tyre === undefined) return theta2;
  const c: number = tyre.crown / (tyre.height - tyre.crown);
  const theta: number = Math.atan(u);
  const s: number = Math.sin(theta);
  const root: number = 1 - c * c * s * s;
  const first: number = (c * Math.cos(theta)) / Math.sqrt(root);
  const second: number = (c * (c * c - 1) * s) / (root * Math.sqrt(root));
  return theta2 * (1 + first) + theta1 * theta1 * second;
}

/*
 * The preferred pedalling cadence when a ride states none, revolutions a
 * minute (`IAutoMovieMotionVehicleDrive.IProps.cadence`, cited there).
 */
const CADENCE: number = 80;

/* Radians per degree. */
const RADIANS: number = Math.PI / 180;
