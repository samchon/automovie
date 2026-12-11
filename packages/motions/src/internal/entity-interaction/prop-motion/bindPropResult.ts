import type { IAutoMovieEngineKernelError, IAutoMovieEngineMotionPlan } from "@automovie/engine";
import type { IAutoMovieEntity, IAutoMovieErrorLocation, IAutoMovieResult, IAutoMovieRigidTransform } from "@automovie/interface";

import type { AutoMovieMotionProp } from "../../../entity/AutoMovieMotionProp";
import { bindEntityRootMotion } from "../../nonhuman-transport/bindEntityRootMotion";
import { describePropMotionFinding } from "./describePropMotionFinding";
import { holdEntityPlan } from "../../nonhuman-transport/holdEntityPlan";

/** Bind the motion actually available, retaining all preparation findings. */
export function bindPropResult<Link extends string, Cause extends string>(
  entity: IAutoMovieEntity<Link>,
  act: string,
  motion: IAutoMovieResult<IAutoMovieEngineMotionPlan | null, IAutoMovieEngineKernelError<Cause>>,
  time: number,
  origin: IAutoMovieErrorLocation,
  placement?: IAutoMovieRigidTransform,
): AutoMovieMotionProp.IRootResult<Link, Cause> {
  const warnings = motion.warnings?.map((warning) =>
    describePropMotionFinding(entity.id, act, warning.cause, warning, origin, "warning"),
  );
  const notices = warnings === undefined ? {} : { warnings };
  const value = motion.value !== null ? bindEntityRootMotion(entity, motion.value).value
    : placement === undefined ? null : holdEntityPlan(entity, placement, time);
  if (motion.success) return { success: true, value, ...notices };
  return {
    success: false,
    value,
    errors: motion.errors.map((error) => describePropMotionFinding(entity.id, act, error.cause, error, origin)),
    ...notices,
  };
}
