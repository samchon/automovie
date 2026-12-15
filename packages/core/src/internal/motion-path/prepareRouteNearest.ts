import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieCoreVector3 } from "../../math/algebra/AutoMovieCoreVector3";
import type { AutoMovieCoreMotionPath } from "../../motion/trajectory/AutoMovieCoreMotionPath";
import type { IPiece } from "./IPiece";
import type { IStop } from "./IStop";

export function prepareRouteNearest(
  sampleAt: (distance: number) => AutoMovieCoreMotionPath.ISample,
  stops: readonly IStop[],
): (point: IAutoMovieVector3) => AutoMovieCoreMotionPath.INearest {
  const pieces: readonly IPiece[] = stops
    .slice(1)
    .map((to: IStop, i: number): IPiece => {
      const from: IStop = stops[i]!;
      const step: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
        to.point,
        from.point,
      );
      return { from, to, step, square: AutoMovieCoreVector3.dot(step, step) };
    });
  return (point: IAutoMovieVector3): AutoMovieCoreMotionPath.INearest => {
    let best: number = Infinity;
    let distance: number = 0;
    for (const { from, to, step, square } of pieces) {
      const along: number =
        square === 0
          ? 0
          : Math.min(
              1,
              Math.max(
                0,
                AutoMovieCoreVector3.dot(
                  AutoMovieCoreVector3.subtract(point, from.point),
                  step,
                ) / square,
              ),
            );
      const gap: number = AutoMovieCoreVector3.distance(
        point,
        AutoMovieCoreVector3.addScaled(from.point, step, along),
      );
      if (gap >= best) continue;
      best = gap;
      distance = from.distance + along * (to.distance - from.distance);
    }
    const sample: AutoMovieCoreMotionPath.ISample = sampleAt(distance);
    return {
      ...sample,
      gap: AutoMovieCoreVector3.distance(point, sample.point),
    };
  };
}
