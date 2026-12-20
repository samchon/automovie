import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanLegAxis,
} from "@automovie/interface";

import { HUMAN_LEG_AXIS_FRAME_STEP } from "./HUMAN_LEG_AXIS_FRAME_STEP";
import { humanLegAxisFrameAt } from "./humanLegAxisFrameAt";

/**
 * The frame's station derivative at s.
 *
 * @param s Station.
 * @param side 0 for the central difference; 1 or -1 for the one-sided
 *   difference of second order toward that side, where nothing exists past a
 *   ring.
 */
export function humanLegAxisFrameRate(
  frames: IAutoMovieHumanLegAxis.IFrames,
  s: number,
  side: 1 | -1 | 0,
): IAutoMovieHumanLegAxis.IFrame {
  const n: AutoMovieVector3Tuple = frames.rotate(s, [0, 1, 0], false);
  function derive(
    pick: (f: IAutoMovieHumanLegAxis.IFrame) => AutoMovieVector3Tuple,
  ): AutoMovieVector3Tuple {
    if (side === 0) {
      const a: AutoMovieVector3Tuple = pick(
        humanLegAxisFrameAt(frames, s - HUMAN_LEG_AXIS_FRAME_STEP),
      );
      const b: AutoMovieVector3Tuple = pick(
        humanLegAxisFrameAt(frames, s + HUMAN_LEG_AXIS_FRAME_STEP),
      );
      return AutoMovieGeometrySolidVector.scale(
        AutoMovieGeometrySolidVector.sub(b, a),
        1 / (2 * HUMAN_LEG_AXIS_FRAME_STEP),
      );
    }
    const d: number = side * HUMAN_LEG_AXIS_FRAME_STEP;
    const p: AutoMovieVector3Tuple = pick(humanLegAxisFrameAt(frames, s));
    const a: AutoMovieVector3Tuple = pick(humanLegAxisFrameAt(frames, s + d));
    const b: AutoMovieVector3Tuple = pick(
      humanLegAxisFrameAt(frames, s + 2 * d),
    );
    return [0, 1, 2].map(
      (c: number): number => (-3 * p[c]! + 4 * a[c]! - b[c]!) / (2 * d),
    ) as AutoMovieVector3Tuple;
  }
  return {
    origin: AutoMovieGeometrySolidVector.scale(n, 1 / n[1]),
    u: derive((f: IAutoMovieHumanLegAxis.IFrame): AutoMovieVector3Tuple => f.u),
    v: derive((f: IAutoMovieHumanLegAxis.IFrame): AutoMovieVector3Tuple => f.v),
    n: derive((f: IAutoMovieHumanLegAxis.IFrame): AutoMovieVector3Tuple => f.n),
  };
}
