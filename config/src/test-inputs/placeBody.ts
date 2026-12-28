import { origin } from "./origin.ts";
import { world } from "./world.ts";

/** A body of a staging where its root begins, in the world unless `start` names a frame. */
export function placeBody<
  Rig, const Frame = never, const Place = never,
  const Shift = never, const Values = never, const Velocity = never,
>(
  id: string,
  rig: Rig,
  start: {
    in?: Frame;
    place?: Place;
    frame?: string;
    shift?: Shift;
    values?: Values;
    velocity?: Velocity;
  } = {},
  fixed: boolean = false,
) {
  return { id, rig, start: { in: world(), place: origin(), ...start }, ...(fixed ? { fixed } : {}) };
}
