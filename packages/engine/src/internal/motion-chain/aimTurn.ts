import type { IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";

import type { IAimRay } from "./IAimRay";
import type { AutoMovieEngineMotionChain } from "../../motion/AutoMovieEngineMotionChain";
import type { ITurn } from "./ITurn";
import type { IAimDifference } from "./IAimDifference";
import { aimDifference } from "./aimDifference";
import { ALIGNED } from "./ALIGNED";

export function aimTurn(
  ray: IAimRay,
  goal: AutoMovieEngineMotionChain.IAimGoal,
): ITurn {
  const { cross, sine, degrees }: IAimDifference = aimDifference(
    ray,
    goal.target,
  );
  if (degrees === 0) return { axis: ray.direction, degrees };
  if (sine > ALIGNED)
    return { axis: AutoMovieEngineVector3.scale(cross, 1 / sine), degrees };
  const up: IAutoMovieVector3 | undefined = goal.up;
  if (up === undefined)
    throw new RangeError(
      "Give the chain aim an up axis for an antiparallel turn.",
    );
  const pointing: IAutoMovieVector3 = ray.direction;
  const across: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    up,
    AutoMovieEngineVector3.scale(
      pointing,
      AutoMovieEngineVector3.dot(up, pointing),
    ),
  );
  if (!(AutoMovieEngineVector3.length(across) > ALIGNED))
    throw new RangeError(
      "A chain aim's up axis lies along the aimed axis, so it cannot choose the turn's side",
    );
  return { axis: AutoMovieEngineVector3.normalize(across), degrees };
}
