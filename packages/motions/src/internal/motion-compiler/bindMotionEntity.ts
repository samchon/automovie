import type { IAutoMovieMotionEntityPlan } from "@automovie/interface";

import type { IMotionEntityDemand } from "./IMotionEntityDemand";
import type { IMotionPoseProjection } from "./IMotionPoseProjection";
import type { IMotionRun } from "./IMotionRun";
import { prepareMotionDemand } from "./demand/prepareMotionDemand";
import { prepareMotionEntityDemand } from "./prepareMotionEntityDemand";

/** Nested consumers may share a projection only from its original immutable producer. */
export function bindMotionEntity(
  run: Pick<IMotionRun, "demand" | "entities">,
  plan: IAutoMovieMotionEntityPlan,
  projection: IMotionPoseProjection | undefined,
): IMotionEntityDemand | undefined {
  if (projection === undefined || projection.plan !== plan) return undefined;
  const known: IMotionEntityDemand | undefined = run.entities?.get(projection);
  if (known !== undefined) return known;
  const bound: IMotionEntityDemand = prepareMotionEntityDemand(
    run.demand ??= prepareMotionDemand(),
    projection,
  );
  (run.entities ??= new Map()).set(projection, bound);
  return bound;
}
