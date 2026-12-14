import type {
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareLerp } from "../keyframes/envelopes/prepareLerp";

export function prepareFormationVectorBlend(
  from: IAutoMovieVector3,
  to: IAutoMovieVector3,
): (u: number) => IAutoMovieVector3 {
  const x = prepareLerp(from.x, to.x);
  const y = prepareLerp(from.y, to.y);
  const z = prepareLerp(from.z, to.z);
  return (u: number): IAutoMovieVector3 => ({ x: x(u), y: y(u), z: z(u) });
}
