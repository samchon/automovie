import {
  AutoMovieEngineGravity,
  AutoMovieEngineMotionVehicle,
  AutoMovieEngineRigidTransform,
} from "@automovie/engine";
import type {
  IAutoMovieMotionGroundFit,
  IAutoMovieMotionPose,
  IAutoMovieMotionSuspension,
  IAutoMovieMotionTrajectory,
  IAutoMovieMotionVehicle,
  IAutoMovieMotionVehicleDrive,
  IAutoMovieMotionVehicleDriveFailure,
  IAutoMovieRigidTransform,
  IAutoMovieTransform,
  IAutoMovieVector3,
  IAutoMovieVehicle,
  IAutoMovieVehicleAckermann,
} from "@automovie/interface";

import { vehicleAdmission } from "./vehicleAdmission";
import { vehicleRide } from "./vehicleRide";
import { vehicleWheels } from "./vehicleWheels";

/*
 * A car on a trajectory: its steered column and knuckles, rolling wheels, a body
 * fitted on its tyres and sprung under its acceleration, and pedals pressed by
 * the acceleration the driver asks for.
 *
 * The column is the bicycle model's Ackermann angle times the steering ratio;
 * uncoupled knuckles take their own wheel's angle and coupled ones are left to
 * their coupling. The driver asks for the speed's gain plus the road load
 * (SAE J1263's coast-down model), so the accelerator holds a speed, a loss
 * within the road load is a lift-off with both pedals released, and the brake
 * answers only a loss beyond it. Standing still, each pedal takes its hold.
 */
export function driveAckermann<Link extends string>(
  props: IAutoMovieMotionVehicleDrive.IProps<Link>,
  vehicle: IAutoMovieVehicleAckermann<Link>,
): vehicleRide.IRide<Link> | IAutoMovieMotionVehicleDriveFailure {
  const trajectory: IAutoMovieMotionTrajectory.IPlan = props.trajectory;
  const refused: IAutoMovieMotionVehicleDriveFailure | null =
    vehicleAdmission.lock(vehicle, trajectory) ?? vehicleAdmission.steps(trajectory);
  if (refused !== null) return refused;
  const wheels: vehicleWheels.IPrepared<Link> = vehicleWheels.prepare(
    props.entity,
    vehicle.wheels,
    vehicle.rear,
    trajectory,
  );
  // Each wheel's spin frame at rest, found once by its link.
  const rests: IAutoMovieTransform[] = vehicle.wheels.map(
    (wheel: IAutoMovieVehicle.IWheel<Link>): IAutoMovieTransform =>
      wheels.frames[
        props.entity.rig.bones.findIndex(
          (bone: (typeof props.entity.rig.bones)[number]): boolean =>
            bone.bone === wheel.spin,
        )
      ]!,
  );
  const coupled: string[] = props.entity.rig.bones
      .filter(
        (bone: (typeof props.entity.rig.bones)[number]): boolean =>
          (bone.joint.type === "revolute" ||
            bone.joint.type === "continuous" ||
            bone.joint.type === "prismatic") &&
          bone.joint.coupling !== undefined,
      )
      .map(
        (bone: (typeof props.entity.rig.bones)[number]): string => bone.bone,
      );
  // The knuckles the lock leaves to their wheel's own angle, on the side of
  // the vehicle their wheel sits.
  const knuckles: IKnuckle<Link>[] = vehicle.wheels.flatMap(
    (wheel: IAutoMovieVehicle.IWheel<Link>, i: number): IKnuckle<Link>[] =>
      wheel.steer !== undefined && !coupled.includes(wheel.steer)
        ? [{ link: wheel.steer, left: rests[i]!.translation.x > 0 }]
        : [],
  );
  const struts: IStrut<Link>[] = vehicle.wheels.flatMap(
    (wheel: IAutoMovieVehicle.IWheel<Link>, i: number): IStrut<Link>[] =>
      wheel.strut !== undefined ? [{ link: wheel.strut, index: i }] : [],
  );
  const load: (speed: number) => number = prepareLoad(vehicle);
  const accelerator: IPedal<Link> | null =
    vehicle.accelerator === undefined
      ? null
      : {
          link: vehicle.accelerator.link,
          press: preparePress(vehicle.accelerator),
        };
  const brake: IPedal<Link> | null =
    vehicle.brake === undefined
      ? null
      : { link: vehicle.brake.link, press: preparePress(vehicle.brake) };
  const fit:
    | vehicleRide.Fitted
    | IAutoMovieMotionVehicleDriveFailure
    | null =
    props.surface === undefined
      ? null
      : vehicleRide.fitted(
          props.surface,
          trajectory,
          vehicle.wheels.map(
            (
              wheel: IAutoMovieVehicle.IWheel<Link>,
              i: number,
            ): IAutoMovieVector3 => {
              const centre: IAutoMovieVector3 = rests[i]!.translation;
              return { x: centre.x, y: centre.y - wheel.radius, z: centre.z };
            },
          ),
        );
  if (fit !== null && "success" in fit) return fit;
  const sprung:
    | IAutoMovieMotionSuspension.IPrepared
    | null
    | IAutoMovieMotionVehicleDriveFailure =
    vehicle.suspension === undefined
      ? null
      : vehicleRide.spring(vehicle.suspension, trajectory);
  if (sprung !== null && "success" in sprung) return sprung;
  return {
    pose: (
      state: IAutoMovieMotionTrajectory.IState,
      t: number,
    ): IAutoMovieMotionPose<Link> => {
      // The chassis and struts use the same support fit at this time.
      const supported: IAutoMovieMotionGroundFit.IFit | undefined = fit?.(
        state,
        t,
      );
      const placement: IAutoMovieTransform =
        supported?.placement ?? state.placement;
      const base: IAutoMovieRigidTransform = {
        position: placement.translation,
        rotation: placement.rotation,
      };
      const offset: IAutoMovieTransform | undefined =
        sprung?.sample(t).offset;
      const root: IAutoMovieRigidTransform =
        offset === undefined
          ? base
          : AutoMovieEngineRigidTransform.compose(base, {
              position: offset.translation,
              rotation: offset.rotation,
            });
      const travels: Partial<Record<Link, number>> = wheels.spins(t);
      // The lock admitted every bend, so the geometry admits every state.
      const steer: IAutoMovieMotionVehicle.ISteer = (
        AutoMovieEngineMotionVehicle.ackermann({
          wheelbase: vehicle.wheelbase,
          track: vehicle.track,
          rear: vehicle.rear,
          curvature: state.curvature,
          reverse: state.reverse,
        }) as IAutoMovieMotionVehicle.ISuccess
      ).value;
      travels[vehicle.column] = vehicle.ratio * steer.mean;
      for (const knuckle of knuckles)
        travels[knuckle.link] = knuckle.left ? steer.left : steer.right;
      if (supported !== undefined) {
        const residuals: number[] = supported.residuals;
        for (const strut of struts) travels[strut.link] = residuals[strut.index]!;
      }
      const gain: number = state.acceleration + load(state.speed);
      const standing: boolean = state.speed === 0 && state.acceleration === 0;
      if (accelerator !== null)
        travels[accelerator.link] = accelerator.press(gain, standing);
      if (brake !== null) travels[brake.link] = brake.press(-gain, standing);
      return { root, links: {}, travels };
    },
    cycles: wheels.cycles,
    instants: [],
    analytic: fit === null && sprung === null,
    settles: sprung === null,
  };
}

/*
 * The road load's deceleration at a speed: `g · rolling + drag · v²` while the
 * vehicle moves (SAE J1263's coast-down model), none at rest or without a
 * stated load.
 */
function prepareLoad<Link extends string>(
  vehicle: IAutoMovieVehicleAckermann<Link>,
): (speed: number) => number {
  const resistance: IAutoMovieVehicle.IResistance | undefined =
    vehicle.resistance;
  return (speed: number): number => {
    if (resistance === undefined || speed === 0) return 0;
    return (
      AutoMovieEngineGravity.STANDARD * resistance.rolling +
      resistance.drag * speed * speed
    );
  };
}

/*
 * A pedal's value for the acceleration it answers: in proportion up to full,
 * or its hold while the vehicle stands still.
 */
function preparePress<Link extends string>(
  pedal: IAutoMovieVehicle.IPedal<Link>,
): (acceleration: number, standing: boolean) => number {
  return (acceleration: number, standing: boolean): number => {
    if (standing) return pedal.hold ?? 0;
    return (
      pedal.travel * Math.min(1, Math.max(0, acceleration / pedal.acceleration))
    );
  };
}

/* A knuckle left to its wheel's own angle: its link and the vehicle's side. */
interface IKnuckle<Link extends string> {
  link: Link;
  left: boolean;
}

/* A strut and the index of the wheel whose residual it takes. */
interface IStrut<Link extends string> {
  link: Link;
  index: number;
}

/* A pedal's link and its value for an acceleration. */
interface IPedal<Link extends string> {
  link: Link;
  press: (acceleration: number, standing: boolean) => number;
}
