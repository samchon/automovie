import type { IAutoMovieVector3 } from "@automovie/interface";

import type { ICameraSample } from "./ICameraSample";
import type { frameInputs } from "./frameInputs";

/** World points of a region, of those of its frames that have a place. Null when none has one. */
export function regionPoints(
  inputs: Pick<ReturnType<typeof frameInputs>, "regions">,
  sample: ICameraSample,
  id: string,
): IAutoMovieVector3[] | null {
  const points: IAutoMovieVector3[] = (inputs.regions.get(id) ?? []).flatMap((
    frame,
  ) => sample.place(frame) ?? []);
  return points.length ? points : null;
}
