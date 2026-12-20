import type { ICar } from "./ICar";
import type { IPosition } from "./IPosition";
import { row } from "./row";

export function place(
  placed: IPosition[][],
  lane: number,
  car: ICar,
  front: number,
): void {
  placed[lane]!.push(row(car, front));
}
