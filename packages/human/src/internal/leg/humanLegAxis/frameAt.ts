import { AutoMovieEngineSolidVector } from "@automovie/engine";
import type { AutoMovieVector3Tuple, IAutoMovieHumanLegAxis } from "@automovie/interface";

import { interpolated } from "./interpolated";
import { PAD } from "./PAD";

export function frameAt(
  frames: IAutoMovieHumanLegAxis.IFrames,
  s: number,
): IAutoMovieHumanLegAxis.IFrame {
  const n: AutoMovieVector3Tuple = frames.rotate(s, [0, 1, 0], false);
  const origin: AutoMovieVector3Tuple = interpolated(
    frames.origins,
    (q: number): AutoMovieVector3Tuple => {
      const d: AutoMovieVector3Tuple = frames.rotate(q, [0, 1, 0], false);
      return AutoMovieEngineSolidVector.scale(d, 1 / d[1]);
    },
    frames.s0 - PAD,
    s,
  );
  return {
    origin: [origin[0], s, origin[2]],
    u: frames.rotate(s, [1, 0, 0]),
    v: frames.rotate(s, [0, 0, 1]),
    n,
  };
}
