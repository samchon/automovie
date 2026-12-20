import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanLegAxis,
} from "@automovie/interface";

import { HUMAN_LEG_AXIS_PAD } from "./HUMAN_LEG_AXIS_PAD";
import { humanLegAxisInterpolated } from "./humanLegAxisInterpolated";

/** The frame at station s, canonical. */
export function humanLegAxisFrameAt(
  frames: IAutoMovieHumanLegAxis.IFrames,
  s: number,
): IAutoMovieHumanLegAxis.IFrame {
  const n: AutoMovieVector3Tuple = frames.rotate(s, [0, 1, 0], false);
  const origin: AutoMovieVector3Tuple = humanLegAxisInterpolated(
    frames.origins,
    (q: number): AutoMovieVector3Tuple => {
      const d: AutoMovieVector3Tuple = frames.rotate(q, [0, 1, 0], false);
      return AutoMovieGeometrySolidVector.scale(d, 1 / d[1]);
    },
    frames.s0 - HUMAN_LEG_AXIS_PAD,
    s,
  );
  return {
    origin: [origin[0], s, origin[2]],
    u: frames.rotate(s, [1, 0, 0]),
    v: frames.rotate(s, [0, 0, 1]),
    n,
  };
}
