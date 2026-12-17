import type {
  AutoMovieHumanSide,
  IAutoMovieMotionFrameTargetProportional,
  IAutoMovieMotionHumanGesture,
  IAutoMovieMotionHumanHand,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IGestureArm } from "./IGestureArm";

/** State a gesturing hand's frame, its palm along +Y and its fingers along +Z. */
export function declareGesturePlace(
  arm: Pick<IGestureArm, "fingers" | "palm">,
  place: IAutoMovieMotionHumanGesture.IPlace,
  side: AutoMovieHumanSide,
  by: IAutoMovieMotionHumanHand.IExplicitComponents,
): IAutoMovieMotionFrameTargetProportional {
  const out: number = side === "left" ? 1 : -1;
  return {
    type: "proportional",
    of: { type: "root" },
    axes: "heading",
    x: distance(place.out, by.out, out),
    y: distance(place.up, by.up, 1),
    z: distance(place.forward, by.forward, 1),
    facing: { z: direction(arm.fingers), y: direction(arm.palm) },
  };

  function direction(
    components: IAutoMovieMotionHumanHand.IExplicitComponents,
  ): IAutoMovieVector3 {
    return {
      x: out * components.out,
      y: components.up,
      z: components.forward,
    };
  }
}

/** One signed distance with a further share of the arm. */
function distance(
  base: IAutoMovieMotionFrameTargetProportional.IDistance,
  arm: number,
  sign: number,
): IAutoMovieMotionFrameTargetProportional.IDistance {
  const shares: IAutoMovieMotionFrameTargetProportional.IDistance["shares"] = {
    ...base.shares,
    upperArm: (base.shares?.upperArm ?? 0) + arm,
    forearm: (base.shares?.forearm ?? 0) + arm,
  };
  return {
    ...base,
    shares: Object.fromEntries(
      Object.entries(shares).map(([measure, share]): [string, number] => [
        measure,
        sign * share,
      ]),
    ),
    ...(base.metres === undefined ? {} : { metres: sign * base.metres }),
  };
}
