import type { IRadii } from "./IRadii";
import { volume } from "./volume";
import { sum } from "./sum";

export function projection(target: number, radii: IRadii): number {
  if (target <= 0) throw new Error("mound law: the volume must be positive");
  const total: number = sum(radii);
  const most: number = volume({ radii, projection: (2 * total) / 3 });
  if (target > most) throw new Error("mound law: a volume of " + target + " mm^3 is more than this base holds, " + most + " mm^3");
  let [low, high]: [number, number] = [0, (2 * total) / 3];
  for (let k: number = 0; k < HALVINGS; ++k) {
    const middle: number = (low + high) / 2;
    if ((Math.PI / 3) * middle ** 2 * (total - middle) < target) low = middle;
    else high = middle;
  }
  return (low + high) / 2;
}

/*
 * Halvings of the projection's bracket: sixty take a bracket of a few hundred millimetres under one unit of a double.
 */
const HALVINGS: number = 60;
