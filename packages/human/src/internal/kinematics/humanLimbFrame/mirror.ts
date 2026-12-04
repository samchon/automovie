import type { IAutoMovieLoftSectionFrame } from "@automovie/interface";

export function mirror(
  f: IAutoMovieLoftSectionFrame,
): IAutoMovieLoftSectionFrame {
  return {
    origin: [f.origin[0], f.origin[1], -f.origin[2]],
    u: [f.u[0], f.u[1], -f.u[2]],
    v: [-f.v[0], -f.v[1], f.v[2]],
  };
}
