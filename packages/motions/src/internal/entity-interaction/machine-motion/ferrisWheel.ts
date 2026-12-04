import type { IAutoMovieMotionProp } from "@automovie/interface";
import type { AutoMovieMotionMachine } from "../../../entity/AutoMovieMotionMachine";
import { announceStroke } from "./announceStroke";
import { stroke } from "./stroke";

/**
 * Index a Ferris wheel to a boarding stop or run it through a turn.
 *
 * Use the axle as `motor`. A gondola parented to the axle can keep its
 * authored attitude with an opposing ratio on a parallel hinge. The plan
 * publishes `depart` and `arrive` and holds at the supplied stop angle.
 *
 * @param props The placed wheel and axle stroke in unwrapped degrees.
 * @returns The wheel plan or the stroke's joint admission failure.
 * @throws {Error} When the profile refuses the stroke's limits.
 */
export function ferrisWheel<Link extends string>(
  props: AutoMovieMotionMachine.IStroke<Link>,
): IAutoMovieMotionProp.ISuccess<Link> | IAutoMovieMotionProp.IFailure {
  return announceStroke(stroke(props));
}
