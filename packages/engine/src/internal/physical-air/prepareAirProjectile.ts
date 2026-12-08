import type {
  IAutoMovieProjectile,
  IAutoMovieProjectileFlight,
  IAutoMovieProjectileState,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import { prepareBallisticProjectileKinematics } from "../projectile-flight/prepareBallisticProjectileKinematics";
import { prepareProjectileDragFlight } from "../projectile-flight/prepareProjectileDragFlight";
import { identity } from "../rotation/quaternion/identity";
import { multiply } from "../rotation/quaternion/multiply";
import { normalize } from "../rotation/quaternion/normalize";
import { prepareAxisAngle } from "../rotation/quaternion/prepareAxisAngle";
import { shortestArcBetween } from "../rotation/shortestArcBetween";
import { length } from "../vectors/vector3/length";
import { PROJECTILE_FORWARD } from "./PROJECTILE_FORWARD";

/** Prepare a reader of a projectile's state `t` seconds after launch. */
export function prepareAirProjectile(
  p: IAutoMovieProjectile,
): (t: number) => IAutoMovieProjectileState {
  const flight: IAutoMovieProjectileFlight | undefined =
    p.drag === undefined
      ? undefined
      : (p.flight ?? prepareProjectileDragFlight(p));
  const state: (t: number) => IAutoMovieProjectileState =
    flight === undefined
      ? prepareBallisticProjectileKinematics(p).state
      : (t: number): IAutoMovieProjectileState => flight.at(t);
  if (p.attitude === undefined) return state;
  switch (p.attitude.kind) {
    case "velocity": {
      const rest: IAutoMovieQuaternion = identity();
      return (t: number): IAutoMovieProjectileState => {
        const moved: IAutoMovieProjectileState = state(t);
        return {
          ...moved,
          rotation:
            length(moved.velocity) > 0
              ? shortestArcBetween(PROJECTILE_FORWARD, moved.velocity)
              : rest,
        };
      };
    }
    case "spin": {
      const launched: IAutoMovieQuaternion = p.attitude.rotation ?? identity();
      const rate: number = p.attitude.rate;
      const turned: (angleDeg: number) => IAutoMovieQuaternion =
        prepareAxisAngle(p.attitude.axis);
      return (t: number): IAutoMovieProjectileState => ({
        ...state(t),
        rotation: normalize(multiply(launched, turned(rate * t))),
      });
    }
    case "fixed": {
      const rotation: IAutoMovieQuaternion = p.attitude.rotation ?? identity();
      return (t: number): IAutoMovieProjectileState => ({
        ...state(t),
        rotation,
      });
    }
  }
}
