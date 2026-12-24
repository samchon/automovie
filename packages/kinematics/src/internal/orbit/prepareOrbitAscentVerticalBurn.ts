import { AutoMovieGeometryGravity as Gravity } from "@automovie/geometry";

import type { IOrbitAscentBurn } from "./IOrbitAscentBurn";
import type { IOrbitAscentFlight } from "./IOrbitAscentFlight";
import { orbitAscentBurnMass } from "./orbitAscentBurnMass";

/** Integrate Tsiolkovsky's constant-flow law along world +Y. */
export function prepareOrbitAscentVerticalBurn(
  burn: IOrbitAscentBurn,
  initial: IOrbitAscentFlight,
): (
  t: number,
) => IOrbitAscentFlight {
  const wet: number = burn.spent + burn.propellant;
  const fractionRate: number = (burn.propellant /
    wet) /
    (burn.end -
    burn.start);
  const net: number = burn.thrust / wet - Gravity.STANDARD;
  return (t: number): IOrbitAscentFlight => {
    const fraction: number = fractionRate * t;
    let speed: number;
    let travel: number;
    if (fraction <= 1 / 32) {
      // Integrate the log series. Separate its leading term from gravity so
      // near-weight thrust retains the first resolvable positive climb.
      const square: number = fraction * fraction;
      speed = net * t + burn.exhaust * square *
        (1 / 2 + fraction * (1 / 3 + fraction * (1 / 4 + fraction *
        (1 / 5 + fraction * (1 / 6 + fraction * (1 / 7 + fraction / 8))))));
      travel = t * ((net * t) / 2 + burn.exhaust * square *
        (1 / 6 + fraction * (1 / 12 + fraction * (1 / 20 + fraction *
        (1 / 30 +
          fraction * (1 / 42 +
          fraction * (1 / 56 +
          fraction / 72)))))));
    } else {
      const mass: number = orbitAscentBurnMass(burn, burn.start + t);
      const removed: number = burn.propellant * (t / (burn.end - burn.start));
      const log: number = Math.log1p(removed / mass);
      speed = burn.exhaust * log - Gravity.STANDARD * t;
      travel = (burn.exhaust * (1 - (mass / removed) * log) -
        (Gravity.STANDARD * t) / 2) * t;
    }
    return {
      distance: initial.distance,
      height: initial.height + initial.up * t + travel,
      ahead: initial.ahead,
      up: initial.up + speed,
    };
  };
}
