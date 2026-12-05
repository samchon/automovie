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
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVehicleTwoWheel,
} from "@automovie/interface";
import {
  admitVehicleRadius,
  admitVehicleLean,
  admitVehicleSteps,
  admitVehicleForward,
  admitVehicleGears,
  admitVehicleCoasts,
} from "./vehicleAdmission";
import { type IPreparedVehicleChain, prepareVehicleChain } from "./vehicleChain";
import { type IVehicleRide, VEHICLE_FORWARD } from "./vehicleRide";
import type { IVehicleRollSample } from "./vehicleRoll";
import { type IPreparedVehicleWheels, prepareVehicleWheels } from "./vehicleWheels";

/**
 * A bicycle or a motorcycle on a trajectory: its root leaned into each bend, its
 * fork turned onto the tyres' contact path, its wheels rolling and its crank
 * pedalled as the rider shifts and freewheels.
 */
export function driveTwoWheel<Link extends string>(
  props: IAutoMovieMotionVehicleDrive.IProps<Link>,
  vehicle: IAutoMovieVehicleTwoWheel<Link>,
): IVehicleRide<Link> | IAutoMovieMotionVehicleDriveFailure {
  const trajectory: IAutoMovieMotionTrajectory.IPlan = props.trajectory;
  const refused: IAutoMovieMotionVehicleDriveFailure | null =
    admitVehicleRadius(vehicle.rear, trajectory) ??
    admitVehicleLean(vehicle, trajectory) ??
    admitVehicleSteps(trajectory) ??
    (vehicle.chain === undefined
      ? null
      : (admitVehicleGears(vehicle.chain) ??
        admitVehicleForward(trajectory) ??
        admitVehicleCoasts(props.coasts ?? [], trajectory)));
  if (refused !== null) return refused;
  const wheels: IPreparedVehicleWheels<Link> = prepareVehicleWheels(
    props.entity,
    vehicle.wheels,
    vehicle.rear,
    trajectory,
  );
  const lean: (state: IAutoMovieMotionTrajectory.IState) => number =
    prepareLean(vehicle);
  const forkTurn: ReturnType<typeof AutoMovieEngineMotionVehicle.prepareFork> =
    AutoMovieEngineMotionVehicle.prepareFork({
      wheelbase: vehicle.wheelbase,
      caster: vehicle.caster,
    });
  const tilt: (degrees: number) => IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareAxisAngle(VEHICLE_FORWARD);
  // The tyres' contact path: the point mass at the centre of mass balances
  // `h φ'' = g sin φ − v² κc cos φ` (Cossalter, Motorcycle Dynamics, 2006,
  // chapter 1), so to follow the lean the trajectory asks, the contacts run on
  // `κc = κ − h φ'' / (v² cos φ)`, `κ` the path's, since `tan φ = v² κ / g`.
  // Entering a bend the lean accelerates, so `κc` turns briefly the other way:
  // the countersteer.
  const contact: (
    state: IAutoMovieMotionTrajectory.IState,
    leanDegrees: number,
  ) => number = prepareContact(vehicle);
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
    | IAutoMovieMotionVehicleDriveFailure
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
          (t: number): number => lean(trajectory.at(t)),
        );
  if (chain !== null && "success" in chain) return chain;
  const driven: Link | undefined = vehicle.chain?.driven;
  return {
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
        rotation: AutoMovieEngineQuaternion.normalize(
          AutoMovieEngineQuaternion.multiply(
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
          forkTurn({ curvature: contact(state, degrees), lean: degrees }),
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

/**
 * Prepare the lean the tyres take at a trajectory state, degrees.
 */
function prepareLean<Link extends string>(
  vehicle: IAutoMovieVehicleTwoWheel<Link>,
): (state: IAutoMovieMotionTrajectory.IState) => number {
  const lean: ReturnType<typeof AutoMovieEngineMotionVehicle.prepareLean> =
    AutoMovieEngineMotionVehicle.prepareLean(vehicle.tyre);
  return (state: IAutoMovieMotionTrajectory.IState): number =>
    lean({
      speed: state.speed,
      curvature: state.reverse ? -state.curvature : state.curvature,
    });
}

/**
 * Prepare the tyres' contact path curvature at a trajectory state and lean.
 */
function prepareContact<Link extends string>(
  vehicle: IAutoMovieVehicleTwoWheel<Link>,
): (state: IAutoMovieMotionTrajectory.IState, leanDegrees: number) => number {
  const height: number | undefined = vehicle.height;
  const rolled: (
    state: IAutoMovieMotionTrajectory.IState,
    sign: number,
  ) => number = prepareRoll(vehicle.tyre);
  return (
    state: IAutoMovieMotionTrajectory.IState,
    leanDegrees: number,
  ): number => {
    const sign: number = state.reverse ? -1 : 1;
    const curvature: number = sign * state.curvature;
    if (height === undefined || state.speed === 0) return curvature;
    const phi: number = leanDegrees * RADIANS;
    return (
      curvature -
      (height * rolled(state, sign)) /
        (state.speed * state.speed * Math.cos(phi))
    );
  };
}

/**
 * Prepare the lean's roll acceleration, radians per second squared, in closed form.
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
function prepareRoll(
  tyre: IAutoMovieMotionVehicle.ITyre | undefined,
): (state: IAutoMovieMotionTrajectory.IState, sign: number) => number {
  const g: number = AutoMovieEngineGravity.STANDARD;
  const c: number | undefined =
    tyre === undefined ? undefined : tyre.crown / (tyre.height - tyre.crown);
  return (state: IAutoMovieMotionTrajectory.IState, sign: number): number => {
    const { speed: v, acceleration: a, jerk: j } = state;
    const k: number = sign * state.curvature;
    const ks: number = sign * state.curvatureRate;
    const kss: number = sign * state.curvatureSecond;
    const u: number = (v * v * k) / g;
    const u1: number = (2 * v * a * k + v * v * v * ks) / g;
    const u2: number =
      (2 * a * a * k +
        2 * v * j * k +
        5 * v * v * a * ks +
        v * v * v * v * kss) /
      g;
    const w: number = 1 + u * u;
    const theta1: number = u1 / w;
    const theta2: number = u2 / w - (2 * u * u1 * u1) / (w * w);
    if (c === undefined) return theta2;
    const theta: number = Math.atan(u);
    const s: number = Math.sin(theta);
    const root: number = 1 - c * c * s * s;
    const first: number = (c * Math.cos(theta)) / Math.sqrt(root);
    const second: number = (c * (c * c - 1) * s) / (root * Math.sqrt(root));
    return theta2 * (1 + first) + theta1 * theta1 * second;
  };
}

/**
 * The preferred pedalling cadence when a ride states none, revolutions a
 * minute (`IAutoMovieMotionVehicleDrive.IProps.cadence`, cited there).
 */
const CADENCE: number = 80;

/** Radians per degree. */
const RADIANS: number = Math.PI / 180;
