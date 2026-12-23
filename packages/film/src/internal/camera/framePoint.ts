import type { IAutoMovieVector3 } from "@automovie/interface";

import type { ICameraSample } from "./ICameraSample";
import type { frameInputs } from "./frameInputs";
import { locateFrame } from "./locateFrame";

export function framePoint(
  inputs: ReturnType<typeof frameInputs>,
  sample: ICameraSample,
  key: object,
): IAutoMovieVector3 | null {
  const selected: ReturnType<typeof inputs.points.get> = inputs.points.get(key);
  return selected ? locateFrame(sample, selected.frame, selected.offset) : null;
}
