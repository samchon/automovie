import type { IAutoMovieLoftSectionFrame } from "../../geometry/loft/IAutoMovieLoftSectionFrame";
import type { IAutoMovieViewAxisJet } from "../../geometry/loft/IAutoMovieViewAxisJet";


/** Copy the frame rows so later callback getters cannot change them. */
export function readOriginalViewJetFrameRows(
  jet: IAutoMovieViewAxisJet.IJet,
): number[][] {
  return [jet.value, jet.first, jet.second].map(
    (frame: IAutoMovieLoftSectionFrame): number[] => [
      ...frame.origin,
      ...frame.u,
      ...frame.v,
    ],
  );
}
