import {
  AutoMovieCoreQuaternion,
  AutoMovieCoreRigidTransform,
} from "@automovie/core";
import type {
  IAutoMovieMotionPose,
  IAutoMovieMotionSuspension,
  IAutoMovieMotionTrajectory,
  IAutoMovieMotionVehicle,
  IAutoMovieMotionVehicleDrive,
  IAutoMovieRigidTransform,
  IAutoMovieTransform,
  IAutoMovieVector3,
  IAutoMovieVehicleAckermann,
} from "@automovie/interface";

import type { VehicleDriveRefusal } from "../VehicleDriveRefusal";
import type { IFrame } from "../prepareVehicleSlides-operations/IFrame";
import type { ISlides } from "../prepareVehicleSlides-operations/ISlides";
import {
  prepareVehicleRideSpring,
  readVehicleFittedRide,
  type VehicleFittedRide,
} from "../vehicleRide";
import {
  prepareVehicleWheels,
  type IPreparedVehicleWheels,
} from "../vehicleWheels";
import type { IAckermannLayout } from "./IAckermannLayout";
import type { IAckermannRide } from "./IAckermannRide";
import type { IAxle } from "./IAxle";
import { prepareAckermannLayout } from "./prepareAckermannLayout";

/** Prepare wheel travel, support and pose on the admitted course and slide windows. */
export function prepareAckermannRide<Link extends string>(
  props: IAutoMovieMotionVehicleDrive.IProps<Link>,
  vehicle: IAutoMovieVehicleAckermann<Link>,
  trajectory: IAutoMovieMotionTrajectory.IPlan,
  slides: ISlides | undefined,
  previous?: IAckermannLayout<Link>,
): IAckermannRide<Link> | VehicleDriveRefusal {
  const yaw: ReturnType<typeof AutoMovieCoreQuaternion.prepareAxisAngle> | undefined =
    slides && AutoMovieCoreQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 });
  const wheels: IPreparedVehicleWheels<Link> = prepareVehicleWheels(
    props.entity,
    vehicle.wheels,
    vehicle.rear,
    trajectory,
    slides,
    previous?.frames ?? "axles",
  );
  const layout: IAckermannLayout<Link> =
    previous ?? prepareAckermannLayout(props, vehicle, wheels.frames);
  const { axles, load, bicycle, accelerator, brake }: IAckermannLayout<Link> = layout;
  const fit: VehicleFittedRide | VehicleDriveRefusal | null =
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
    | VehicleDriveRefusal =
    vehicle.suspension === undefined
      ? null
      : prepareVehicleRideSpring(vehicle.suspension, trajectory);
  if (sprung !== null && "success" in sprung) return sprung;
  const rootAt = (
    state: IAutoMovieMotionTrajectory.IState,
    t: number,
    supported: ReturnType<VehicleFittedRide> | undefined = fit?.(state, t),
    steeringDistance?: number,
    steeringSlide?: IFrame,
  ): IAutoMovieRigidTransform => {
    const placement: IAutoMovieTransform =
      supported?.placement ?? state.placement;
    // A live state can change between steering and placement. Preserve the
    // second read, sharing the private interpolation even for an empty window.
    let slide: IFrame | undefined = steeringSlide;
    if (slides !== undefined) {
      const distance: number = state.distance;
      if (!Object.is(distance, steeringDistance))
        slide = slides.frame(distance);
    }
    const base: IAutoMovieRigidTransform = {
      position: placement.translation,
      rotation:
        slide && slide.angle !== 0 && yaw
          ? AutoMovieCoreQuaternion.multiply(
              placement.rotation,
              yaw(slide.angle),
            )
          : placement.rotation,
    };
    const offset: IAutoMovieTransform | undefined = sprung?.sample(t).offset;
    return offset === undefined
      ? base
      : AutoMovieCoreRigidTransform.prepareCompose(base)({
          position: offset.translation,
          rotation: offset.rotation,
        });
  };
  return {
    layout,
    fitted: fit !== null,
    root: (
      state: IAutoMovieMotionTrajectory.IState,
      t: number,
    ): IAutoMovieRigidTransform => rootAt(state, t),
    pose: (
      state: IAutoMovieMotionTrajectory.IState,
      t: number,
    ): IAutoMovieMotionPose<Link> => {
      // The chassis and struts use the same support fit at this time.
      const supported: ReturnType<VehicleFittedRide> | undefined = fit?.(
        state,
        t,
      );
      const distance: number | undefined =
        slides === undefined ? undefined : state.distance;
      const slide: IFrame | undefined =
        distance === undefined ? undefined : slides?.frame(distance);
      const root: IAutoMovieRigidTransform = rootAt(
        state, t, supported, distance, slide,
      );
      // The pose's travels are keyed by link, as its contract states them.
      const travels: Partial<Record<Link, number>> = {};
      for (const spin of wheels.spins(wheels.sample(t, state)))
        travels[spin.link] = spin.degrees;
      // The lock admitted every bend, so the geometry admits every state.
      const steering: ReturnType<typeof bicycle> = bicycle(state);
      if (!steering.success) throw new RangeError(steering.errors[0]!.reason);
      const steer: IAutoMovieMotionVehicle.ISteer = steering.value;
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
      if (load !== undefined) {
        const gain: number = state.acceleration + load(state.speed);
        const standing: boolean = state.speed === 0 && state.acceleration === 0;
        if (accelerator !== null)
          travels[accelerator.link] = accelerator.press(gain, standing);
        if (brake !== null) travels[brake.link] = brake.press(-gain, standing);
      }
      return { root, links: {}, travels };
    },
    cycles: wheels.cycles,
    instants: [],
    analytic: fit === null && sprung === null && slides === undefined,
    settles: sprung === null,
  };
}
