import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import type { IOneFootRootCourse } from "./IOneFootRootCourse";

/** Apply the existing cubic absorption profile along the incoming tangent. */
export function prepareOneFootLandingCourse(
  root: IAutoMovieVector3,
  incoming: IAutoMovieVector3,
  start: number,
  end: number,
  depth: number,
  share: (ratio: number) => number,
): IOneFootRootCourse {
  const travel: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    incoming,
    depth / -incoming.y,
  );
  const seconds: number = (3 * depth) / -incoming.y;
  const bottom: number = start + seconds;
  AutoMovieMotionHumanRefusal.Bound.above("end", end, bottom, "s");
  const lowest: IAutoMovieVector3 = AutoMovieEngineVector3.add(root, travel);
  const rise: number = end - bottom;
  return {
    bottom,
    position: (t: number): IAutoMovieVector3 =>
      t < bottom
        ? AutoMovieEngineVector3.addScaled(
            root,
            travel,
            1 - (1 - (t - start) / seconds) ** 3,
          )
        : { ...lowest, y: lowest.y + depth * share((t - bottom) / rise) },
    rock: (): number => 0,
  };
}

