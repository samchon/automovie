import type {
  IAutoMovieCompilePerformShotCameras,
  IAutoMovieEnginePerformShotGateContext,
} from "@automovie/interface";
import { IAutoMovieProductionFrameRate } from "@automovie/interface";
import { AutoMovieEngineProduction } from "../AutoMovieEngineProduction";

/*
 * The exact delivery rate, or undefined when no `fps` is stated or it is
 * refused.
 */
export function deliveryFrameRate(
  context: IAutoMovieEnginePerformShotGateContext,
  format: IAutoMovieCompilePerformShotCameras.IProps["frameFormat"],
): IAutoMovieProductionFrameRate | undefined {
  if (format?.fps === undefined) return undefined;
  try {
    return AutoMovieEngineProduction.resolveProductionFrameRate({
      fps: format.fps,
      frameRate: format.frameRate,
    });
  } catch (error) {
    context.out.push(
      "range",
      "$input.frameFormat.fps",
      error instanceof Error ? error.message : String(error),
      format.fps,
    );
    return undefined;
  }
}
