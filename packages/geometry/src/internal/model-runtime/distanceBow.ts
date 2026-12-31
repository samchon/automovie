import { distance } from "../vectors/vector3";
import type { IMechanismMove } from "./IMechanismMove";
import type { IStanding } from "./IStanding";
import { bowOf } from "./bowOf";

/**
 * Bound how far the distance of two places leaves a straight line over a quarter of a way.
 *
 * With `speed` and `acceleration` of the one place seen from the other, a distance of at least
 * `least` changes its rate by at most the acceleration and the square of the speed over `least`.
 */
export function distanceBow(
  a: IStanding, b: IStanding, from: IMechanismMove.Travels, to: IMechanismMove.Travels,
): number {
  // Two places that the same joints move stand still to each other.
  if (a.move.leads === b.move.leads && a.move.follows === b.move.follows) return 0;
  const [first, second] = [a.move.rates(a.at, from, to), b.move.rates(b.at, from, to)];
  const speed: number = first.speed + second.speed;
  const [start, end] = [from, to].map((travels) =>
    distance(a.move.place(a.at, ...travels), b.move.place(b.at, ...travels)));
  const least: number = (start! + end! - speed) / 2;
  return bowOf(speed, least > 0
    ? (speed * speed) / least + first.acceleration + second.acceleration
    : Infinity);
}
