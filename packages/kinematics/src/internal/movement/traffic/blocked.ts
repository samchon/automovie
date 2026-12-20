import type { ICar } from "./ICar";
import type { IPosition } from "./IPosition";

export function blocked(
  rows: readonly IPosition[],
  car: ICar,
  front: number,
): boolean {
  return rows.some((other: IPosition): boolean => other.id !== car.id &&
    other.rear < front && front - car.data.source.length < other.front,
  );
}
