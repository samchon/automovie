import { AutoMovieCoreMotionVehicle } from "@automovie/core";
import type {
  IAutoMovieMotionVehicleDrive,
  IAutoMovieVector3,
  IAutoMovieVehicle,
  IAutoMovieVehicleAckermann,
} from "@automovie/interface";

import type { IAckermannLayout } from "./IAckermannLayout";
import type { IAxle } from "./IAxle";
import type { IPedal } from "./IPedal";
import { prepareLoad } from "./prepareLoad";
import { preparePress } from "./preparePress";

/** Resolve the rig and control geometry that survives a change of course. */
export function prepareAckermannLayout<Link extends string>(
  props: IAutoMovieMotionVehicleDrive.IProps<Link>,
  vehicle: IAutoMovieVehicleAckermann<Link>,
  frames: IAckermannLayout<Link>["frames"],
): IAckermannLayout<Link> {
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
        frames[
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
  const load: ((speed: number) => number) | undefined =
    vehicle.accelerator === undefined && vehicle.brake === undefined
      ? undefined
      : prepareLoad(vehicle);
  const bicycle: ReturnType<
    typeof AutoMovieCoreMotionVehicle.prepareAckermann
  > = AutoMovieCoreMotionVehicle.prepareAckermann({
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
  return { frames, axles, load, bicycle, accelerator, brake };
}
