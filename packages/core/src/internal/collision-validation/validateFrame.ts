import type { IAutoMovieRigidTransform } from "@automovie/interface";

import { AutoMovieCoreViolationCollector } from "../validation-diagnostics/AutoMovieCoreViolationCollector";

/**
 * Admit a rigid frame's unit rotation, appending a failure at its field path.
 */
export function validateFrame(
  frame: IAutoMovieRigidTransform,
  path: string,
  label: string,
  collector: AutoMovieCoreViolationCollector,
): void {
  collector.unitQuaternion(
    `${path}.rotation`,
    frame.rotation,
    `${label} rotation`,
  );
}
