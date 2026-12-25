import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { AutoMovieHumanCanonicalBind } from "../../../skeleton/rig/AutoMovieHumanCanonicalBind";
import type { IHumanBodySources } from "../../body-anatomy/IHumanBodySources";
import type { IHumanFootFrame } from "../../body-anatomy/IHumanFootFrame";
import type { IHumanFootPrior } from "../../digit/IHumanFootPrior";
import { humanFootFrameOf } from "../../foot/foot-frame/humanFootFrameOf";
import { HUMAN_FOOT_PRIOR_PRIOR } from "../../foot/foot-prior/HUMAN_FOOT_PRIOR_PRIOR";
import type { IHumanLimbRest } from "../../kinematics/IHumanLimbRest";

/** Rear planes, metatarsal heads and toe pads in the calibrated stance. */
export function humanCanonicalFeet(
  original: IHumanBodySources.IOriginal,
  limbs: IHumanLimbRest.IOutput,
): Omit<AutoMovieHumanCanonicalBind.IOutput, "bones" | "stature"> {
  /** A point on the floor at `[a, u]` of the foot. */
  function floorAt(
    side: "left" | "right",
    a: number,
    u: number,
  ): AutoMovieVector3Tuple {
    const leg: IHumanLimbRest.ILeg = limbs.leg(side);
    const frame: IHumanFootFrame.IFrame = humanFootFrameOf(
      original.limbs.feet[side],
    );
    const [x, , z]: AutoMovieVector3Tuple = frame.at(a, u, 0);
    return [leg.shift[0] + x, leg.shift[1], leg.shift[2] + (side === "left" ? z : -z)];
  }
  /** A point on the heel's rear plane at `u` across the foot. */
  function heel(side: "left" | "right", u: number): AutoMovieVector3Tuple {
    return floorAt(side, 0, u);
  }
  /**
   * Each toe's half depth at its distal pad, hallux first: MakeHuman's pad
   * breadth over the toe's shaft, and its depth over breadth there.
   *
   * @reference [MakeHuman](https://github.com/makehumancommunity/makehuman): the
   * proportions of the toes
   */
  function toeRadii(side: "left" | "right"): number[] {
    const frame: IHumanFootFrame.IFrame = humanFootFrameOf(
      original.limbs.feet[side],
    );
    return HUMAN_FOOT_PRIOR_PRIOR.toes.map(
      (t: IHumanFootPrior.IToe): number =>
        0.5 * t.breadth * frame.B * t.pulp * t.depth,
    );
  }
  // The foot's axis runs from the heel's rear plane through the hallux tip.
  const axis: number = HUMAN_FOOT_PRIOR_PRIOR.toes[0]!.tip[1];
  const middle: number = HUMAN_FOOT_PRIOR_PRIOR.heel;
  return {
    heels: { left: heel("left", axis), right: heel("right", axis) },
    heelMiddles: { left: heel("left", middle), right: heel("right", middle) },
    toeRadii: { left: toeRadii("left"), right: toeRadii("right") },
    // ANSUR II's foot breadth is across the metatarsal heads: the plan's
    // whole breadth at the first head.
    ballMiddles: {
      left: floorAt("left", HUMAN_FOOT_PRIOR_PRIOR.first, 0.5),
      right: floorAt("right", HUMAN_FOOT_PRIOR_PRIOR.first, 0.5),
    },
    ballBreadths: {
      left: original.limbs.feet.left.breadth,
      right: original.limbs.feet.right.breadth,
    },
  };
}
