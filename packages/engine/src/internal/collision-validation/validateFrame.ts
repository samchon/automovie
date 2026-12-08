import type { IAutoMovieRigidTransform } from "@automovie/interface";

import { AutoMovieEngineViolationCollector } from "../validation-diagnostics/AutoMovieEngineViolationCollector";

/**
 * Admit a rigid frame's unit rotation, appending a failure at its field path.
 */
export function validateFrame(
  frame: IAutoMovieRigidTransform,
  path: string,
  label: string,
  collector: AutoMovieEngineViolationCollector,
): void {
  collector.unitQuaternion(
    `${path}.rotation`,
    frame.rotation,
    `${label} rotation`,
  );
}
