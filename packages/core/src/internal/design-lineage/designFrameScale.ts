import type {
  IAutoMovieDesignScaleCandidate,
  IAutoMovieDesignSourceFrame,
} from "@automovie/interface";

export function designFrameScale(
  frame: IAutoMovieDesignSourceFrame,
): number | null {
  if (frame.scale === null) return null;
  const candidate: IAutoMovieDesignScaleCandidate | undefined =
    frame.scaleCandidates.find(
      (entry: IAutoMovieDesignScaleCandidate): boolean =>
        entry.id === frame.scale,
    );
  return candidate === undefined ? null : candidate.metersPerUnit;
}
