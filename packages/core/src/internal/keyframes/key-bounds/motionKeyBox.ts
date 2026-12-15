import type { IAutoMovieVector3 } from "@automovie/interface";

import type {
  AutoMovieCoreMotionKeyCurve as Curve,
} from "../../../motion/interpolation/AutoMovieCoreMotionKeyCurve";
import type { IMotionKeyHull } from "./IMotionKeyHull";

/** Build the frozen box spanned by the x, y and z key hulls. */
export function motionKeyBox(hulls: readonly IMotionKeyHull[]): Curve.IBox {
  function corner(side: keyof Curve.IRange): Readonly<IAutoMovieVector3> {
    return Object.freeze({
      x: hulls[0]!.range[side],
      y: hulls[1]!.range[side],
      z: hulls[2]!.range[side],
    });
  }
  return Object.freeze({ low: corner("low"), high: corner("high") });
}
