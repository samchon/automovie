import type { IAutoMovieMotionHumanOperand } from "@automovie/interface";

import { AutoMovieMotionHumanPose } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanPose";
import type { ICarriage } from "./ICarriage";

/** Lay movements that come and go between two instants over whatever the body does. */
export function repeated(
  swings: readonly ICarriage.ISwing[],
  start: string,
  end: string,
): readonly IAutoMovieMotionHumanOperand<string>[] {
  return swings.map(({ angles, repeat }) =>
    AutoMovieMotionHumanPose.add<string>({ start, end, angles, repeat }),
  );
}
