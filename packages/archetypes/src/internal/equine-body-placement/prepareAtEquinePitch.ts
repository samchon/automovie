import { AutoMovieEngineGravity, AutoMovieEngineMath } from "@automovie/engine";

import type { IEquinePitchPlan } from "./IEquinePitchPlan";
import type { IEquinePitchTilt } from "./IEquinePitchTilt";
import { aboutEquinePitch } from "./aboutEquinePitch";

/**
 * The tilt at a film second.
 * Parameter pitch: The plan.
 * Returns: The reader of the film second: the tilt; zero outside the
 * push-off, flight and landing stance.
 */
export function prepareAtEquinePitch(pitch: IEquinePitchPlan): (t: number) => IEquinePitchTilt {
  const { push, takeoff, landing, absorb, centre, rise, turn, launch } =
    pitch;
  const flight: number = landing - takeoff;
  const lifting: (u: number) => number =
    AutoMovieEngineMath.prepareCubicHermiteValue(
      0,
      0,
      rise,
      turn,
      takeoff - push,
    );
  const settling: (u: number) => number =
    AutoMovieEngineMath.prepareCubicHermiteValue(
      rise + turn * flight,
      turn,
      0,
      0,
      absorb - landing,
    );
  return (t: number): IEquinePitchTilt => {
    if (t <= push || t >= absorb) return { y: 0, z: 0, pitch: 0 };
    let height: number;
    let angle: number;
    if (t <= takeoff) {
      const tau: number = t - push;
      height = (launch * tau * tau) / (2 * (takeoff - push));
      angle = lifting(tau / (takeoff - push));
    } else if (t >= landing) {
      const left: number = absorb - t;
      height =
        (-(launch - AutoMovieEngineGravity.STANDARD * flight) * left * left) /
        (2 * (absorb - landing));
      angle = settling((t - landing) / (absorb - landing));
    } else {
      const tau: number = t - takeoff;
      height =
        (launch * (takeoff - push)) / 2 +
        launch * tau -
        (AutoMovieEngineGravity.STANDARD * tau * tau) / 2;
      angle = rise + turn * tau;
    }
    const turned: IEquinePitchTilt = aboutEquinePitch(centre, angle);
    return { ...turned, y: turned.y + height };
  };
}
