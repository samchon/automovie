import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieCoreVector3 } from "../../math/algebra/AutoMovieCoreVector3";
import type { AutoMovieCoreMotionChain } from "../../motion/evaluation/AutoMovieCoreMotionChain";
import { ALIGNED } from "./ALIGNED";
import type { IAimDifference } from "./IAimDifference";
import type { IAimRay } from "./IAimRay";
import type { ITurn } from "./ITurn";
import { aimDifference } from "./aimDifference";

export function aimTurn(
  ray: IAimRay,
  goal: AutoMovieCoreMotionChain.IAimGoal,
): ITurn {
  const { cross, sine, degrees }: IAimDifference = aimDifference(
    ray,
    goal.target,
  );
  if (degrees === 0) return { axis: ray.direction, degrees };
  if (sine > ALIGNED)
    return { axis: AutoMovieCoreVector3.scale(cross, 1 / sine), degrees };
  const up: IAutoMovieVector3 | undefined = goal.up;
  if (up === undefined)
    throw new RangeError(
      "Give the chain aim an up axis for an antiparallel turn.",
    );
  const pointing: IAutoMovieVector3 = ray.direction;
  const across: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
    up,
    AutoMovieCoreVector3.scale(
      pointing,
      AutoMovieCoreVector3.dot(up, pointing),
    ),
  );
  if (AutoMovieCoreVector3.length(across) <= ALIGNED)
    throw new RangeError(
      "A chain aim's up axis lies along the aimed axis, so it cannot choose the turn's side",
    );
  return { axis: AutoMovieCoreVector3.normalize(across), degrees };
}
