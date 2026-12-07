import type { IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";

import type { IAimRay } from "./IAimRay";
import type { AutoMovieEngineMotionChain } from "../../motion/AutoMovieEngineMotionChain";
import type { ITurn } from "./ITurn";
import { aimTurn } from "./aimTurn";

export function offsetAimTurn(
  ray: IAimRay,
  pivot: IAutoMovieVector3,
  goal: AutoMovieEngineMotionChain.IAimGoal,
): ITurn | null {
  const toward: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    goal.target,
    pivot,
  );
  const range: number = AutoMovieEngineVector3.length(toward);
  if (range === 0) return null;
  const offset: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    ray.origin,
    pivot,
  );
  const along: number = AutoMovieEngineVector3.dot(offset, ray.direction);
  const across: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    offset,
    AutoMovieEngineVector3.scale(ray.direction, along),
  );
  const radius: number = AutoMovieEngineVector3.length(across);
  if (radius > range) return null;
  const ratio: number = radius / range;
  const projected: number = range * Math.sqrt((1 - ratio) * (1 + ratio));
  if (projected <= along) return null;
  return aimTurn(
    {
      origin: pivot,
      direction: AutoMovieEngineVector3.normalize(
        AutoMovieEngineVector3.add(
          across,
          AutoMovieEngineVector3.scale(ray.direction, projected),
        ),
      ),
    },
    goal,
  );
}
