import type { weightPlace } from "../weightPlace";
import { SHOULDER_PLACE } from "./SHOULDER_PLACE";

type Distance = weightPlace.IProps["up"];

/** A distance from the shoulders in shares of the arm; its whole length is 1. */
export function armDistance(share: number): Distance {
  return { from: SHOULDER_PLACE, shares: { upperArm: share, forearm: share, hand: share * 0.45 } };
}
