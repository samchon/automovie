import {
  AutoMovieEngineGravity,
  AutoMovieEngineMotionVehicle,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
} from "@automovie/engine";
import type {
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
import { prepareVehicleSlides } from "./prepareVehicleSlides";
import { admitVehicleLock, admitVehicleSteps } from "./vehicleAdmission";
import {
  type IVehicleRide,
  type VehicleFittedRide,
  readVehicleFittedRide,
  prepareVehicleRideSpring,
} from "./vehicleRide";
import { type IPreparedVehicleWheels, prepareVehicleWheels } from "./vehicleWheels";

/**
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
): IVehicleRide<Link> | IAutoMovieMotionVehicleDriveFailure {
  const trajectory: IAutoMovieMotionTrajectory.IPlan = props.trajectory;
  const refused: IAutoMovieMotionVehicleDriveFailure | null =
    admitVehicleLock(vehicle, trajectory) ??
    admitVehicleSteps(trajectory);
  if (refused !== null) return refused;
  const slides = props.slips?.length
    ? prepareVehicleSlides(vehicle, trajectory, props.slips)
    : undefined;
  if (slides && "success" in slides) return slides;
  const yaw =
    slides && AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 });
  const wheels: IPreparedVehicleWheels<Link> = prepareVehicleWheels(
    props.entity,
    vehicle.wheels,
    vehicle.rear,
    trajectory,
    slides,
  );
  const coupled: string[] = props.entity.rig.bones
    .filter(
      (bone: (typeof props.entity.rig.bones)[number]): boolean =>
        (bone.joint.type === "revolute" ||
          bone.joint.type === "continuous" ||
          bone.joint.type === "prismatic") &&
        bone.joint.coupling !== undefined,
    )
    .map((bone: (typeof props.entity.rig.bones)[number]): string => bone.bone);
  // Each wheel's place of contact at rest, found once by its spin link, the
  // knuckle the lock leaves to its own angle on the side of the vehicle it
  // sits, and its strut.
  const axles: IAxle<Link>[] = vehicle.wheels.map(
    (wheel: IAutoMovieVehicle.IWheel<Link>): IAxle<Link> => {
      const centre: IAutoMovieVector3 =
        wheels.frames[
          props.entity.rig.bones.findIndex(
            (bone: (typeof props.entity.rig.bones)[number]): boolean =>
              bone.bone === wheel.spin,
          )
        ]!.translation;
      return {
        contact: { x: centre.x, y: centre.y - wheel.radius, z: centre.z },
        knuckle:
          wheel.steer !== undefined && !coupled.includes(wheel.steer)
            ? { link: wheel.steer, left: centre.x > 0 }
            : undefined,
        strut: wheel.strut,
      };
    },
  );
  const load: (speed: number) => number = prepareLoad(vehicle);
  const bicycle: ReturnType<
    typeof AutoMovieEngineMotionVehicle.prepareAckermann
  > = AutoMovieEngineMotionVehicle.prepareAckermann({
    wheelbase: vehicle.wheelbase,
    track: vehicle.track,
    rear: vehicle.rear,
  });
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
  const fit: VehicleFittedRide | IAutoMovieMotionVehicleDriveFailure | null =
    props.surface === undefined
      ? null
      : readVehicleFittedRide(
          props.surface,
          trajectory,
          axles.map((axle: IAxle<Link>): IAutoMovieVector3 => axle.contact),
          axles.some((axle: IAxle<Link>): boolean => axle.strut !== undefined)
            ? "residuals"
            : "placement",
        );
  if (fit !== null && "success" in fit) return fit;
  const sprung:
    | IAutoMovieMotionSuspension.IPrepared
    | null
    | IAutoMovieMotionVehicleDriveFailure =
    vehicle.suspension === undefined
      ? null
      : prepareVehicleRideSpring(vehicle.suspension, trajectory);
  if (sprung !== null && "success" in sprung) return sprung;
  return {
    pose: (
      state: IAutoMovieMotionTrajectory.IState,
      t: number,
    ): IAutoMovieMotionPose<Link> => {
      // The chassis and struts use the same support fit at this time.
      const supported: ReturnType<VehicleFittedRide> | undefined = fit?.(
        state,
        t,
      );
      const placement: IAutoMovieTransform =
        supported?.placement ?? state.placement;
      const slide = slides?.frame(state.distance);
      const base: IAutoMovieRigidTransform = {
        position: placement.translation,
        rotation:
          slide && slide.angle !== 0 && yaw
            ? AutoMovieEngineQuaternion.multiply(
                placement.rotation,
                yaw(slide.angle),
              )
            : placement.rotation,
      };
      const offset: IAutoMovieTransform | undefined = sprung?.sample(t).offset;
      const root: IAutoMovieRigidTransform =
        offset === undefined
          ? base
          : AutoMovieEngineRigidTransform.prepareCompose(base)({
              position: offset.translation,
              rotation: offset.rotation,
            });
      // The pose's travels are keyed by link, as its contract states them.
      const travels: Partial<Record<Link, number>> = {};
      for (const spin of wheels.spins(wheels.sample(t, state)))
        travels[spin.link] = spin.degrees;
      // The lock admitted every bend, so the geometry admits every state.
      const steer: IAutoMovieMotionVehicle.ISteer = (
        bicycle({
          curvature: state.curvature,
          reverse: state.reverse,
        }) as IAutoMovieMotionVehicle.ISuccess
      ).value;
      travels[vehicle.column] =
        vehicle.ratio * (steer.mean + (slide?.mean ?? 0));
      for (const axle of axles)
        if (axle.knuckle !== undefined)
          travels[axle.knuckle.link] = axle.knuckle.left
            ? steer.left + (slide?.left ?? 0)
            : steer.right + (slide?.right ?? 0);
      // The fit's residuals follow the contacts, which are the axles' order.
      const residuals: readonly number[] | undefined = supported?.residuals;
      if (residuals !== undefined)
        axles.forEach((axle: IAxle<Link>, i: number): void => {
          if (axle.strut !== undefined) travels[axle.strut] = residuals[i]!;
        });
      const gain: number = state.acceleration + load(state.speed);
      const standing: boolean = state.speed === 0 && state.acceleration === 0;
      if (accelerator !== null)
        travels[accelerator.link] = accelerator.press(gain, standing);
      if (brake !== null) travels[brake.link] = brake.press(-gain, standing);
      return { root, links: {}, travels };
    },
    cycles: wheels.cycles,
    instants: [],
    analytic: fit === null && sprung === null && slides === undefined,
    settles: sprung === null,
  };
}

/**
 * The road load's deceleration at a speed: `g · rolling + drag · v²` while the
 * vehicle moves (SAE J1263's coast-down model), none at rest or without a
 * stated load.
 */
function prepareLoad<Link extends string>(
  vehicle: IAutoMovieVehicleAckermann<Link>,
): (speed: number) => number {
  const resistance: IAutoMovieVehicle.IResistance | undefined =
    vehicle.resistance;
  if (resistance === undefined) return (): number => 0;
  // The rolling part is the same at every speed.
  const rolling: number = AutoMovieEngineGravity.STANDARD * resistance.rolling;
  return (speed: number): number =>
    speed === 0 ? 0 : rolling + resistance.drag * speed * speed;
}

/**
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

/**
 * A wheel: its place of contact at rest, the knuckle the lock leaves to its
 * own angle (its link and the vehicle's side) and the strut that takes its
 * residual.
 */
interface IAxle<Link extends string> {
  contact: IAutoMovieVector3;
  knuckle: { link: Link; left: boolean } | undefined;
  strut: Link | undefined;
}

/** A pedal's link and its value for an acceleration. */
interface IPedal<Link extends string> {
  link: Link;
  press: (acceleration: number, standing: boolean) => number;
}
