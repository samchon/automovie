import type { IAutoMovieMotionProp } from "@automovie/interface";
import type { AutoMovieMotionMachine } from "../../../entity/AutoMovieMotionMachine";
import { announceStroke } from "./announceStroke";
import { stroke } from "./stroke";

/**
 * Run a crank-slider engine or pump through an authored angular stroke.
 *
 * Use the crank as `motor`. Give the piston a `crankSlider` coupling in
 * the rig, as in MuJoCo `da8449a`, `model/slider_crank/slider_crank.xml`.
 * An unwrapped continuous crank can make several turns in either direction.
 * The plan holds both end poses and publishes `depart` and `arrive`.
 *
 * @param props The placed engine and crank stroke in degrees.
 * @returns The engine plan or the stroke's joint admission failure.
 * @throws {Error} When the profile refuses the stroke's limits.
 */
export function crankSlider<Link extends string>(
  props: AutoMovieMotionMachine.IStroke<Link>,
): IAutoMovieMotionProp.ISuccess<Link> | IAutoMovieMotionProp.IFailure {
  return announceStroke(stroke(props));
}
