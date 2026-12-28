import { origin } from "./origin.ts";
import { world } from "./world.ts";

/** A body of a staging where its root begins, in the world unless `start` names a frame. */
export function placeBody<Rig, const Start extends object = object>(
  id: string,
  rig: Rig,
  start?: Start,
  fixed: boolean = false,
) {
  return { id, rig, start: { in: world(), place: origin(), ...start }, ...(fixed ? { fixed } : {}) };
}
