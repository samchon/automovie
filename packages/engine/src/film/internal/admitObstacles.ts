import type {
  IAutoMovieCameraClearanceObstacleState,
  IAutoMovieCameraClearanceSample,
} from "@automovie/interface";
import { assertBox } from "./assertBox";

/*
 * Admit a sample's obstacles, refusing a repeated id or a bad box.
 */
export function admitObstacles(
  sample: IAutoMovieCameraClearanceSample,
  sampleIndex: number,
): readonly IAutoMovieCameraClearanceObstacleState[] {
  sample.obstacles.forEach(
    (
      obstacle: IAutoMovieCameraClearanceObstacleState,
      obstacleIndex: number,
    ): void => {
      if (
        sample.obstacles.some(
          (earlier: IAutoMovieCameraClearanceObstacleState, index: number): boolean =>
            index < obstacleIndex && earlier.node === obstacle.node,
        )
      )
        throw new Error(
          `$input.samples[${sampleIndex}].obstacles[${obstacleIndex}].node duplicates "${obstacle.node}"`,
        );
      assertBox(
        obstacle.bounds,
        `$input.samples[${sampleIndex}].obstacles[${obstacleIndex}].bounds`,
      );
    },
  );
  return sample.obstacles;
}
