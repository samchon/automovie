import type { IAutoMovieVector3 } from "@automovie/interface";

import type { ICameraSample } from "./ICameraSample";
import type { frameInputs } from "./frameInputs";
import { framePoint } from "./framePoint";

export function regionPoints(
  inputs: ReturnType<typeof frameInputs>,
  sample: ICameraSample,
  id: string,
): IAutoMovieVector3[] | null {
  const keys: readonly object[] | undefined = inputs.regions.get(id);
  if (!keys?.length) return null;
  const points: IAutoMovieVector3[] = [];
  for (const key of keys) {
    const point: IAutoMovieVector3 | null = framePoint(inputs, sample, key);
    if (!point) return null;
    points.push(point);
  }
  return points;
}
