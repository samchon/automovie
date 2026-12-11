import {
  IAutoMovieProductionFrameRate,
  type IAutoMovieCompilePerformShotCameras,
  type IAutoMovieEnginePerformShotGateContext,
} from "@automovie/interface";

import { prepareProductionFrameRate } from "../production-clock/prepareProductionFrameRate";

/**
 * The exact delivery rate, or undefined when no `fps` is stated or it is
 * refused.
 */
export function deliveryFrameRate(
  context: IAutoMovieEnginePerformShotGateContext,
  format: IAutoMovieCompilePerformShotCameras.IProps["frameFormat"],
): IAutoMovieProductionFrameRate | undefined {
  if (format?.fps === undefined) return undefined;
  const checked: ReturnType<typeof prepareProductionFrameRate> = prepareProductionFrameRate({
    fps: format.fps,
    frameRate: format.frameRate,
  }, "$input.frameFormat");
  if (checked.success) return checked.value;
  context.out.items.push(...checked.errors);
  return undefined;
}
