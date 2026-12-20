import type { ICar } from "./ICar";
import type { ITrafficKey } from "./ITrafficKey";

export function readKey(
  car: ICar,
  time: number,
  speed: number,
): ITrafficKey {
  return {
    time,
    lane: car.lane,
    distance: car.distance,
    speed,
    change: car.change,
  };
}
