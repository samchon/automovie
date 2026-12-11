import type { IAutoMovieEngineKernelError, IAutoMovieEngineMotionPlan } from "@automovie/engine";
import type { IAutoMovieEntity, IAutoMovieError, IAutoMovieResult, IAutoMovieRigidTransform } from "@automovie/interface";

import type { AutoMovieMotionProp } from "../../../entity/AutoMovieMotionProp";
import { bindEntityRootMotion } from "../../nonhuman-transport/bindEntityRootMotion";
import { describePropMotionFinding } from "./describePropMotionFinding";
import { holdEntityPlan } from "../../nonhuman-transport/holdEntityPlan";

/** Bind the motion actually available, retaining all preparation findings. */
export function bindPropResult<Link extends string, Cause extends string>(
  entity: IAutoMovieEntity<Link>,
  act: string,
  motion:
    | IAutoMovieResult.ISuccess<IAutoMovieEngineMotionPlan, IAutoMovieEngineKernelError<Cause>>
    | IAutoMovieResult.IFailure<IAutoMovieEngineMotionPlan | null, IAutoMovieEngineKernelError<Cause>>,
  time: number,
  origin: IAutoMovieError.ILocation,
  placement?: IAutoMovieRigidTransform,
): AutoMovieMotionProp.IRootResult<Link, Cause> {
  const warnings = motion.warnings?.map((warning) =>
    describePropMotionFinding(entity.id, act, warning.cause, warning, origin, "warning"),
  );
  const notices = warnings === undefined ? {} : { warnings };
  if (motion.success)
    return { ...bindEntityRootMotion(entity, motion.value), ...notices };
  return {
    success: false,
    value: motion.value !== null ? bindEntityRootMotion(entity, motion.value).value
      : placement === undefined ? null : holdEntityPlan(entity, placement, time),
    errors: motion.errors.map((error) => describePropMotionFinding(entity.id, act, error.cause, error, origin)),
    ...notices,
  };
}
