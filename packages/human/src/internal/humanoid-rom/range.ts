import type { IHumanAngleRange } from "./IHumanAngleRange";

/* Keep anatomical interval endpoints in their authored order. */
export function range(min: number, max: number): IHumanAngleRange {
  return {
    min,
    max,
  };
}
