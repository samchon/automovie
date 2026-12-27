import { eventsOfImpacts } from "../strike-resolving/eventsOfImpacts";
import { assembleMovement } from "./assembleMovement";

/** Include declared impacts in both the draft and the named motion. */
export function writeMovement(
  timed: Parameters<typeof assembleMovement>[0],
  movement: Parameters<typeof assembleMovement>[1],
  props: Parameters<typeof assembleMovement>[2],
): ReturnType<typeof assembleMovement> {
  return assembleMovement(timed, movement, props, eventsOfImpacts);
}
