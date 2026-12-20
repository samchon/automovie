import type { ICar } from "./ICar";
import type { IPosition } from "./IPosition";
import type { ITrafficLane } from "./ITrafficLane";
import { place } from "./place";

export function positions(
  lanes: readonly ITrafficLane[],
  cars: readonly ICar[],
): IPosition[][] {
  const placed: IPosition[][] = lanes.map((): IPosition[] => []);
  for (const car of cars) {
    if (car.left) continue;
    place(placed, car.lane, car, car.distance);
    if (car.change !== undefined)
      place(placed, car.change.lane, car, car.distance + car.change.shift);
    for (const { lane, shift } of car.tails)
      place(placed, lane, car, car.distance + shift);
  }
  return placed;
}
