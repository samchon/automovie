import { tilt } from "./tilt";

export function joint(flexion: number): number {
  return flexion > 0 ? flexion - tilt(flexion, 0) : flexion;
}
