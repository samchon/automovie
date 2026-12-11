import {
  AutoMovieEngineValidation,
  AutoMovieEngineViolationCollector,
} from "@automovie/engine";
import type {
  IAutoMovieConstraintViolation,
  IAutoMovieTransform,
} from "@automovie/interface";

/**
 * Admit a rigid environment frame before it can move geometry or a contact.
 *
 * @param frame Translation in metres, unit rotation and unit scale.
 * @param path Source path used in the diagnostic.
 * @throws {Error} If the transform has a malformed component or a scale other
 *   than one.
 */
export function requireEnvironmentFrame(
  frame: IAutoMovieTransform,
  path: string,
): void {
  const error: string | undefined = environmentFrameError(frame, path);
  if (error !== undefined) throw new Error(error);
}

/** Describe the first invalid component of a rigid environment frame. */
export function environmentFrameError(
  frame: IAutoMovieTransform,
  path: string,
): string | undefined {
  const collector: AutoMovieEngineViolationCollector = new AutoMovieEngineViolationCollector();
  AutoMovieEngineValidation.validateTransformScalars({
    transform: frame,
    path,
    label: "environment frame",
    collector,
  });
  const violation: IAutoMovieConstraintViolation | undefined =
    collector.items[0];
  if (violation !== undefined)
    return `${violation.path}: ${violation.expected}`;
  if (frame.scale.x !== 1 || frame.scale.y !== 1 || frame.scale.z !== 1)
    return `${path}.scale: environment frames require unit scale`;
  return undefined;
}
