import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieCoreVector3 } from "../../math/algebra/AutoMovieCoreVector3";
import type { AutoMovieCoreMotionChain } from "../../motion/evaluation/AutoMovieCoreMotionChain";
import type { IAimRay } from "./IAimRay";
import type { ITurn } from "./ITurn";
import { aimTurn } from "./aimTurn";

export function offsetAimTurn(
  ray: IAimRay,
  pivot: IAutoMovieVector3,
  goal: AutoMovieCoreMotionChain.IAimGoal,
): ITurn | null {
  const toward: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
    goal.target,
    pivot,
  );
  const range: number = AutoMovieCoreVector3.length(toward);
  if (range === 0) return null;
  const offset: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
    ray.origin,
    pivot,
  );
  const along: number = AutoMovieCoreVector3.dot(offset, ray.direction);
  const across: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
    offset,
    AutoMovieCoreVector3.scale(ray.direction, along),
  );
  const radius: number = AutoMovieCoreVector3.length(across);
  if (radius > range) return null;
  const ratio: number = radius / range;
  const projected: number = range * Math.sqrt((1 - ratio) * (1 + ratio));
  if (projected <= along) return null;
  return aimTurn(
    {
      origin: pivot,
      direction: AutoMovieCoreVector3.normalize(
        AutoMovieCoreVector3.add(
          across,
          AutoMovieCoreVector3.scale(ray.direction, projected),
        ),
      ),
    },
    goal,
  );
}
