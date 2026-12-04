import type { IAutoMovieMotionProp } from "@automovie/interface";
import type { AutoMovieMotionMachine } from "../../../entity/AutoMovieMotionMachine";
import { announceStroke } from "./announceStroke";
import { stroke } from "./stroke";

/**
 * Move a drawbridge leaf and its counterweight between stops.
 *
 * Use the leaf hinge as `motor`. Put the counterweight and any paired leaf
 * on the rig as its followers. The plan holds both end poses and publishes
 * `depart` and `arrive`. A reverse stroke closes the bridge.
 *
 * @param props The placed bridge and hinge stroke in degrees.
 * @returns The bridge plan or the stroke's joint admission failure.
 * @throws {Error} When the profile refuses the stroke's limits.
 */
export function drawbridge<Link extends string>(
  props: AutoMovieMotionMachine.IStroke<Link>,
): IAutoMovieMotionProp.ISuccess<Link> | IAutoMovieMotionProp.IFailure {
  return announceStroke(stroke(props));
}
