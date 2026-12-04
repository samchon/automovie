import type { IRadii } from "./IRadii";

export function sum(radii: IRadii): number {
  return radii.medial + radii.lateral + radii.inferior;
}
