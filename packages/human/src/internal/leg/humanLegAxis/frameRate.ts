import { AutoMovieEngineSolidVector } from "@automovie/engine";
import type { AutoMovieVector3Tuple, IAutoMovieHumanLegAxis } from "@automovie/interface";
import { AutoMovieHumanLegVector } from "../../../generation/AutoMovieHumanLegVector";

import { frameAt } from "./frameAt";
import { FRAME_STEP } from "./FRAME_STEP";

export function frameRate(
  frames: IAutoMovieHumanLegAxis.IFrames,
  s: number,
  side: 1 | -1 | 0,
): IAutoMovieHumanLegAxis.IFrame {
  const n: AutoMovieVector3Tuple = frames.rotate(s, [0, 1, 0], false);
  function derive(
    pick: (f: IAutoMovieHumanLegAxis.IFrame) => AutoMovieVector3Tuple,
  ): AutoMovieVector3Tuple {
    if (side === 0) {
      const a: AutoMovieVector3Tuple = pick(frameAt(frames, s - FRAME_STEP));
      const b: AutoMovieVector3Tuple = pick(frameAt(frames, s + FRAME_STEP));
      return AutoMovieEngineSolidVector.scale(
        AutoMovieHumanLegVector.sub(b, a),
        1 / (2 * FRAME_STEP),
      );
    }
    const d: number = side * FRAME_STEP;
    const p: AutoMovieVector3Tuple = pick(frameAt(frames, s));
    const a: AutoMovieVector3Tuple = pick(frameAt(frames, s + d));
    const b: AutoMovieVector3Tuple = pick(frameAt(frames, s + 2 * d));
    return [0, 1, 2].map(
      (c: number): number => (-3 * p[c]! + 4 * a[c]! - b[c]!) / (2 * d),
    ) as AutoMovieVector3Tuple;
  }
  return {
    origin: AutoMovieEngineSolidVector.scale(n, 1 / n[1]),
    u: derive(
      (f: IAutoMovieHumanLegAxis.IFrame): AutoMovieVector3Tuple => f.u,
    ),
    v: derive(
      (f: IAutoMovieHumanLegAxis.IFrame): AutoMovieVector3Tuple => f.v,
    ),
    n: derive(
      (f: IAutoMovieHumanLegAxis.IFrame): AutoMovieVector3Tuple => f.n,
    ),
  };
}
