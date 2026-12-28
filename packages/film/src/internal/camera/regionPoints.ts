import type { IAutoMovieVector3 } from "@automovie/interface";

import type { ICameraSample } from "./ICameraSample";
import type { frameInputs } from "./frameInputs";

/**
 * World points of a region, combining its staged frames and any environment
 * anchors or regions that have a place. Null when none has one.
 */
export function regionPoints(
  inputs: Pick<ReturnType<typeof frameInputs>, "regions"> &
    Partial<Pick<ReturnType<typeof frameInputs>, "environmentTargets">>,
  sample: ICameraSample,
  id: string,
): IAutoMovieVector3[] | null {
  const points: IAutoMovieVector3[] = (inputs.regions.get(id) ?? []).flatMap((
    frame,
  ) => sample.place(frame) ?? []);
  const envTargets = inputs.environmentTargets?.get(id);
  if (envTargets?.length && sample.environmentPoints) {
    for (const target of envTargets) {
      const resolved: readonly IAutoMovieVector3[] | null =
        sample.environmentPoints(target.path);
      if (resolved?.length) points.push(...resolved);
    }
  }
  return points.length ? points : null;
}
