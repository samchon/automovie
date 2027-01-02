import { assembleMovement } from "./assembleMovement";

/** Assemble a draft or final named motion from pure kinematic pieces without impact synthesis. */
export function writeMovement(
  timed: Parameters<typeof assembleMovement>[0],
  movement: Parameters<typeof assembleMovement>[1],
  props: Parameters<typeof assembleMovement>[2],
): ReturnType<typeof assembleMovement> {
  return assembleMovement(timed, movement, props);
}
