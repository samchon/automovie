import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import type { AutoMovieEngineMotionPath } from "../../motion/AutoMovieEngineMotionPath";
import type { IPiece } from "./IPiece";
import type { IStop } from "./IStop";

export function prepareRouteNearest(
  sampleAt: (distance: number) => AutoMovieEngineMotionPath.ISample,
  stops: readonly IStop[],
): (point: IAutoMovieVector3) => AutoMovieEngineMotionPath.INearest {
  const pieces: readonly IPiece[] = stops
    .slice(1)
    .map((to: IStop, i: number): IPiece => {
      const from: IStop = stops[i]!;
      const step: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        to.point,
        from.point,
      );
      return { from, to, step, square: AutoMovieEngineVector3.dot(step, step) };
    });
  return (point: IAutoMovieVector3): AutoMovieEngineMotionPath.INearest => {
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
                AutoMovieEngineVector3.dot(
                  AutoMovieEngineVector3.subtract(point, from.point),
                  step,
                ) / square,
              ),
            );
      const gap: number = AutoMovieEngineVector3.distance(
        point,
        AutoMovieEngineVector3.addScaled(from.point, step, along),
      );
      if (gap >= best) continue;
      best = gap;
      distance = from.distance + along * (to.distance - from.distance);
    }
    const sample: AutoMovieEngineMotionPath.ISample = sampleAt(distance);
    return {
      ...sample,
      gap: AutoMovieEngineVector3.distance(point, sample.point),
    };
  };
}
