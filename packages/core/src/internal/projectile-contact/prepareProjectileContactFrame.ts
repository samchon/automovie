import type {
  IAutoMovieProjectile,
  IAutoMovieProjectileState,
  IAutoMovieResolveContactEvents,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareAirProjectile } from "../physical-air/prepareAirProjectile";
import { rotateVector } from "../rotation/quaternion";
import { add } from "../vectors/vector3";

/** Bind the swept endpoints when the query needs the flight state. */
export function prepareProjectileContactFrame(
  projectile: IAutoMovieProjectile,
  offset: IAutoMovieVector3 | undefined,
): (seconds: number) => IAutoMovieResolveContactEvents.IWeaponFrame {
  const at: (seconds: number) => IAutoMovieProjectileState =
    prepareAirProjectile(projectile);
  if (offset === undefined)
    return (seconds: number): IAutoMovieResolveContactEvents.IWeaponFrame => ({
      position: at(seconds).position,
      tail: undefined,
    });
  return (seconds: number): IAutoMovieResolveContactEvents.IWeaponFrame => {
    const { position, rotation }: IAutoMovieProjectileState = at(seconds);
    return {
      position,
      tail: add(position, rotateVector(rotation!, offset)),
    };
  };
}
