import { NAVICULAR_OVER_FOOT_LENGTH } from "./NAVICULAR_OVER_FOOT_LENGTH";

export function navicular(footLength: number): number {
  return NAVICULAR_OVER_FOOT_LENGTH * footLength;
}
