import { AutoMovieEngineEnvelope } from "@automovie/engine";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanFootFrame,
  IAutoMovieHumanFootGuide,
  IAutoMovieHumanFootWebLine,
} from "@automovie/interface";

/**
 * World points of knots read in the fan's own planes.
 *
 * A height scales with the foot's length in the yaw fan and with the
 * malleolus at the ankle ring, handed over by a smoothstep across the turn
 * (from the square plane's share of the stations to the ring), so no
 * person's knots fall out of order where a length-scaled and a
 * malleolus-scaled height would disagree.
 *
 * @param frame The foot's frame.
 * @param line The web line.
 */
export function humanFootGuideFanned(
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
