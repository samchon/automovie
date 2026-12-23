import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IBinding } from "../binding/IBinding";
import type { ICameraSample } from "./ICameraSample";
import type { frameInputs } from "./frameInputs";
import { framePoint } from "./framePoint";

export function targetPoint(
  inputs: ReturnType<typeof frameInputs>,
  sample: ICameraSample,
  target: Exclude<IBinding["shot"]["focus"], { type: "keys" }>,
  second: number,
): IAutoMovieVector3 | null {
  if (target.type === "point") return target.point;
  if (target.type === "path") return inputs.paths.get(target)?.(second)?.position ?? null;
  return framePoint(inputs, sample, target);
}
