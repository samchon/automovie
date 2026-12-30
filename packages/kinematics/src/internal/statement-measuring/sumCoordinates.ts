import type { IAutoMovieResolvedCoordinateUse } from "@automovie/interface";

import type { IComparison } from "./IComparison";
import type { IMeasuringScene } from "./IMeasuringScene";

/**
 * The value of a coordinate, or the sum of those that divide a share, with its change.
 *
 * @returns `null` when the body is not in the pose.
 */
export function sumCoordinates(
  scene: IMeasuringScene,
  { body, coordinates }: IAutoMovieResolvedCoordinateUse,
): IComparison | null {
  const state = scene.poseByBody === undefined
    ? scene.pose.bodies.find((one) => one.body === body)
    : scene.poseByBody[body];
  if (state === undefined) return null;
  const own: IMeasuringScene.IColumns | undefined = scene.columnsByBody === undefined
    ? scene.columns.find((one) => one.body === body)
    : scene.columnsByBody[body];
  const change: Float64Array = new Float64Array(scene.width + 1);
  let value: number = 0;
  for (const coordinate of coordinates) {
    value += state.values[coordinate]!;
    const column: number = own?.freedoms.indexOf(6 + coordinate) ?? -1;
    if (column >= 0) change[own!.first + column] = 1;
    else if (state.rates !== null)
      change[scene.width] = change[scene.width]! + state.rates[coordinate]!;
  }
  return {
    value: Float64Array.of(value),
    change: [change],
    drifts: state.rates !== null,
  };
}
