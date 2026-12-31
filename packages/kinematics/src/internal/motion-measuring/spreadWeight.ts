import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieRigMass, IAutoMovieVector3 } from "@automovie/interface";

import type { IMovingFrame } from "./IMovingFrame";
import type { IWrenchSpread } from "./IWrenchSpread";
import { SPREAD_ROUNDING } from "./SPREAD_ROUNDING";
import { spreadProduct } from "./spreadProduct";
import { spreadTimes } from "./spreadTimes";

/**
 * Bound what has to act on the links of a body over a span, about a point that stays where it is.
 *
 * A tensor of inertia lengthens a turning speed by at most its Frobenius norm. Turned by an angle it changes that
 * product by at most twice the angle.
 *
 * @param masses The links with one mass over the whole span.
 * @param centres The frame of each centre of mass in the middle of the span, with its spread.
 * @param attached Which links load the root, or `null` for all.
 * @param about The point.
 */
export function spreadWeight(
  masses: readonly IAutoMovieRigMass[],
  centres: readonly IMovingFrame[],
  attached: Uint8Array | null,
  gravity: IAutoMovieVector3,
  about: IAutoMovieVector3,
): IWrenchSpread {
  const { distance, length, subtract } = AutoMovieGeometryVector3;
  let [force, moment]: [number, number] = [0, 0];
  for (const [link, { mass, moments, products }] of masses.entries()) {
    if (attached && !attached[link]) continue;
    const { acceleration, position, spread, turning, turningRate } = centres[link]!;
    if (!spread) return { force: Infinity, moment: Infinity };
    const isStill: boolean = spread.position === 0 && spread.angle === 0 && spread.turning === 0 &&
      spread.acceleration === 0 && spread.turningRate === 0;
    if (isStill) continue;
    const push: number = mass * length(subtract(acceleration, gravity));
    const pushOff: number = spreadTimes(mass, spread.acceleration) +
      SPREAD_ROUNDING * mass * (length(acceleration) + length(gravity));
    const { x, y, z } = moments;
    const inertia: number = Math.sqrt(
      x * x + y * y + z * z +
        2 * (products.x * products.x + products.y * products.y + products.z * products.z),
    );
    const turn: number = length(turning);
    const gain: number = length(turningRate);
    const spun = (size: number, off: number): number =>
      spreadTimes(inertia, off) + spreadTimes(2 * spread.angle, inertia * size);
    const lever: number = distance(position, about);
    force += pushOff;
    moment += spun(gain, spread.turningRate) +
      spreadProduct(turn, spread.turning, inertia * turn, spun(turn, spread.turning)) +
      spreadProduct(lever, spread.position, push, pushOff) +
      SPREAD_ROUNDING * (inertia * (gain + turn * turn) + (lever + length(position) + length(about)) * push);
  }
  return { force, moment };
}
