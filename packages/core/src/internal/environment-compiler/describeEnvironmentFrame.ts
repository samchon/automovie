import type {
  IAutoMovieConstraintViolation,
  IAutoMovieTransform,
} from "@automovie/interface";

import { validateTransformScalars } from "../model-validation/validateTransformScalars";
import { AutoMovieCoreViolationCollector } from "../validation-diagnostics/AutoMovieCoreViolationCollector";

/** Why a frame is no rigid placement, or `null` for one that is. */
export function describeEnvironmentFrame(
  frame: IAutoMovieTransform,
): string | null {
  const { translation, rotation, scale } = frame;
  for (const axis of ["x", "y", "z"] as const)
    if (!Number.isFinite(translation[axis]))
      return `its position ${axis} of ${translation[axis]} is no finite number`;
  for (const axis of ["x", "y", "z", "w"] as const)
    if (!Number.isFinite(rotation[axis]))
      return `its rotation ${axis} of ${rotation[axis]} is no finite number`;
  const collector: AutoMovieCoreViolationCollector =
    new AutoMovieCoreViolationCollector();
  validateTransformScalars({
    transform: frame,
    path: "frame",
    label: "frame",
    collector,
  });
  const violation: IAutoMovieConstraintViolation | undefined =
    collector.items[0];
  if (violation !== undefined) return violation.expected;
  return scale.x === 1 && scale.y === 1 && scale.z === 1
    ? null
    : `its scale of ${scale.x}, ${scale.y}, ${scale.z} is not 1`;
}
