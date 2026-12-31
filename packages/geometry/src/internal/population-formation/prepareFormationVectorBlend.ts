import type {
  IAutoMovieVector3,
} from "@automovie/interface";

import { blendFormationPoint } from "./blendFormationPoint";

export function prepareFormationVectorBlend(
  from: IAutoMovieVector3,
  to: IAutoMovieVector3,
): (u: number) => IAutoMovieVector3 {
  const start: IAutoMovieVector3 = { x: from.x, y: from.y, z: from.z };
  const end: IAutoMovieVector3 = { x: to.x, y: to.y, z: to.z };
  return (u: number): IAutoMovieVector3 => blendFormationPoint(start, end, u);
}
