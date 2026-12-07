import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanFoot,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IStaggerPendulumEntry } from "../IStaggerPendulumEntry";

/**
 * Each entry sole's ankle-relative extent along an axis, the larger of the
 * two.
 */
export function extent(
  outlines: IStaggerPendulumEntry["outlines"],
  entered: Record<AutoMovieHumanSide, IAutoMovieMotionHumanFoot.IPlacement>,
  axis: IAutoMovieVector3,
): number {
  return Math.max(
    ...(["left", "right"] as const).map(
      (side: AutoMovieHumanSide): number => {
        const along: number[] = outlines[side].map(
          (q: IAutoMovieVector3): number =>
            AutoMovieEngineVector3.dot(AutoMovieEngineVector3.subtract(q, entered[side].ankle), axis),
        );
        return Math.max(...along) - Math.min(...along);
      },
    ),
  );
}
