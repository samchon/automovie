import { AutoMovieCorePhysicalProp } from "@automovie/core";
import type {
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionProp,
  IAutoMovieResult,
  IAutoMovieTrajectoryIntegrationError,
} from "@automovie/interface";

import type { AutoMovieMotionProp } from "../../../primitives/entity/prop/AutoMovieMotionProp";
import { bindPropResult } from "./bindPropResult";

/**
 * Stage a rolling ball, barrel or wheel over its declared support.
 *
 * @see AutoMovieCorePhysicalProp.roll
 */
export function roll<Link extends string>(
  props: AutoMovieMotionProp.IRootMotion<Link, AutoMovieCorePhysicalProp.IRoll>,
): IAutoMovieResult<
  IAutoMovieMotionEntityPlan<Link> | null,
  IAutoMovieMotionProp.IError<AutoMovieCorePhysicalProp.RefusalKind> | IAutoMovieTrajectoryIntegrationError
> {
  const roll: ReturnType<typeof AutoMovieCorePhysicalProp.roll> =
    AutoMovieCorePhysicalProp.roll(props.motion);
  const { entity, motion } = props;
  return bindPropResult(
    entity,
    "roll",
    roll,
    motion.start,
    {
      filmTime: motion.start,
      point: motion.from.position,
    },
    motion.from,
  );
}
