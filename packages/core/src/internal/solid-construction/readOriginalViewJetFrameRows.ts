import type {
  IAutoMovieLoftSectionFrame,
  IAutoMovieViewAxisJet,
} from "@automovie/interface";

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
