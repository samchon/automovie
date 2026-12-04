import { AutoMovieEngineEnvelope } from "@automovie/engine";
import type { AutoMovieVector3Tuple, IAutoMovieHumanFootFrame, IAutoMovieHumanFootGuide, IAutoMovieHumanFootWebLine } from "@automovie/interface";

export function fanned(
  frame: IAutoMovieHumanFootFrame.IFrame,
  line: IAutoMovieHumanFootWebLine.IWebLine,
  knots: readonly IAutoMovieHumanFootGuide.IFanKnot[],
): AutoMovieVector3Tuple[] {
  const square: number = line.square / line.end;
  const smooth = AutoMovieEngineEnvelope.prepareSmooth();

  return knots.map(
    (q: IAutoMovieHumanFootGuide.IFanKnot): AutoMovieVector3Tuple => {
      const w: number = smooth((q[0] - square) / (1 - square));

      return frame.at(
        q[1],
        q[2],
        (1 - w) * q[3] * frame.L + w * q[4] * frame.H,
      );
    },
  );
}
