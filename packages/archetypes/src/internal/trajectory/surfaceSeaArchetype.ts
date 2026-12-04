import type { IAutoMovieMotionGround } from "@automovie/interface";

import type { AutoMovieArchetypeSea } from "../../core/AutoMovieArchetypeSea";

export function surfaceSeaArchetype(sea: AutoMovieArchetypeSea.ISea, t: number): IAutoMovieMotionGround {
  return {
    height: (x: number, z: number): number => sea.elevation(x, z, t),
  };
}
