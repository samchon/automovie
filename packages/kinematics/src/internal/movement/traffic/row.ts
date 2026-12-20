import type { ICar } from "./ICar";
import type { IPosition } from "./IPosition";

export function row(car: ICar, front: number): IPosition {
  return {
    id: car.id,
    front,
    rear: front - car.data.source.length,
    speed: car.speed,
  };
}
