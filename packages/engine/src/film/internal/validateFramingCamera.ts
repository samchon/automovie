import type { IAutoMovieEnginePerformShotGateContext } from "@automovie/interface";
import { IAutoMovieCamera } from "@automovie/interface";
import { describeInvalidValue } from "../../validation/internal/describeInvalidValue";

/*
 * Refuse a camera the framing solve cannot compile a move from.
 */
export function validateFramingCamera(
  context: IAutoMovieEnginePerformShotGateContext,
  camera: IAutoMovieCamera,
  path: string,
): void {
  if (camera.fovY <= 0 || camera.fovY >= 180)
    context.out.push(
      "range",
      `${path}.fovY`,
      `a camera that frames must have a vertical field of view within (0, 180)°, but "${describeInvalidValue(camera.id)}" has ${describeInvalidValue(camera.fovY)}`,
      camera.fovY,
    );
}
