import type {
  IAutoMovieCameraClearanceObstacleState,
  IAutoMovieCameraClearanceSample,
  IAutoMovieEvaluateCameraClearanceBox,
} from "@automovie/interface";
import { assertBox } from "./assertBox";

/*
 * Map a sample's obstacles by id, refusing a repeated id or a bad box.
 */
export function obstaclesByNode(
  sample: IAutoMovieCameraClearanceSample,
  sampleIndex: number,
): Map<string, IAutoMovieEvaluateCameraClearanceBox> {
  const result: Map<string, IAutoMovieEvaluateCameraClearanceBox> = new Map();
  sample.obstacles.forEach(
    (
      obstacle: IAutoMovieCameraClearanceObstacleState,
      obstacleIndex: number,
    ): void => {
      if (result.has(obstacle.node))
        throw new Error(
          `$input.samples[${sampleIndex}].obstacles[${obstacleIndex}].node duplicates "${obstacle.node}"`,
        );
      assertBox(
        obstacle.bounds,
        `$input.samples[${sampleIndex}].obstacles[${obstacleIndex}].bounds`,
      );
      result.set(obstacle.node, obstacle.bounds);
    },
  );
  return result;
}
