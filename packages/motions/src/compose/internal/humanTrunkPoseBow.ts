import type {
  IAutoMovieMotionHumanBalance,
  IAutoMovieMotionHumanLean,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
} from "@automovie/interface";

import { humanBalanceShift } from "./humanBalanceShift";
import { HumanPhysics } from "../../law/internal/HumanPhysics";
import { humanTrunkPoseTip } from "./humanTrunkPoseTip";

/*
 * A bow: the trunk pitched by a share of a peak, and with the balance option
 * (`IAutoMovieMotionHumanBalance`, off by default) the hips moved back by the
 * balance shift solved once at the peak (humanBalanceShift) and
 * scaled between by the pitch's sine, the lever of the trunk's weight ahead
 * of the hips.
 * Parameter props: The body, the standing posture, the peak and the window.
 * Returns: The primitive, on the root and the trunk.
 * When the peak is not positive.
 */
export function humanTrunkPoseBow(
  props: IAutoMovieMotionHumanLean.IBow,
  window: IAutoMovieMotionHumanBalance.Window = HumanPhysics.prepare(
    props,
    { balance: { by: "hips" } },
    0,
    { duration: props.to, events: [] },
  ),
): IAutoMovieMotionHumanPrimitive {
  if (props.peak <= 0) throw new Error("A bow's peak pitch is positive");
  if (window?.by === "trunk")
    HumanPhysics.unsupported(
      window.by,
      "the bow prescribes the trunk pitch and counterbalances with the hips",
    );
  function sine(degrees: number): number {
    return Math.sin((degrees * Math.PI) / 180);
  }
  // Without the balance option the hips stay where they stand: no centre
  // of mass is read. With it, the hips' shift per unit of the pitch's sine
  // is solved once, at the peak, with the plan.
  const lean: number =
    window === null
      ? 0
      : humanBalanceShift(
          props.body,
          (back: number): IAutoMovieMotionHumanPosture =>
            humanTrunkPoseTip(props.body, props.standing, props.peak, back),
        ) / sine(props.peak);
  return {
    channels: ["root", "trunk"],
    reads: ["root", "trunk"],
    from: props.from,
    to: props.to,
    write: (
      posture: IAutoMovieMotionHumanPosture,
      seconds: number,
    ): IAutoMovieMotionHumanPosture => {
      const pitch: number =
        props.peak * Math.min(1, Math.max(0, props.weight(seconds)));
      const weight: number = HumanPhysics.weightAt(window, seconds);
      if (weight === 0 || pitch === 0)
        return humanTrunkPoseTip(props.body, posture, pitch, 0);
      return humanTrunkPoseTip(props.body, posture, pitch, lean * sine(pitch) * weight);
    },
  };
}
