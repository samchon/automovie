import type {
  IAutoMovieCameraClearanceSample,
  IAutoMovieEvaluateCameraClearanceBox,
} from "@automovie/interface";

import { assertBox } from "./assertBox";

/**
 * Admit a sample's obstacles, refusing a repeated id or a bad box.
 */
export function admitObstacles(
  sample: IAutoMovieCameraClearanceSample,
  sampleIndex: number,
): Map<string, IAutoMovieEvaluateCameraClearanceBox> {
  const boxes: Map<string, IAutoMovieEvaluateCameraClearanceBox> = new Map();
  for (const [index, { node, bounds }] of sample.obstacles.entries()) {
    const path: string = `$input.samples[${sampleIndex}].obstacles[${index}]`;
    if (boxes.has(node)) throw new Error(`${path}.node duplicates "${node}"`);
    assertBox(bounds, `${path}.bounds`);
    boxes.set(node, bounds);
  }
  return boxes;
}
