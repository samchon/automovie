import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IBinding } from "../binding/IBinding";
import type { ICameraSample } from "./ICameraSample";
import type { frameInputs } from "./frameInputs";

/** World point of a target at an instant. Null where it has no place. */
export function targetPoint(
  inputs: ReturnType<typeof frameInputs>,
  sample: ICameraSample,
  target: Exclude<IBinding["shot"]["focus"], { type: "keys" }>,
): IAutoMovieVector3 | null {
  if (target.type === "point") return target.point;
  if (target.type === "path")
    return inputs.paths.get(target)?.(sample.filmSecond, sample.side)?.position ??
    null;
  return sample.place(target);
}
