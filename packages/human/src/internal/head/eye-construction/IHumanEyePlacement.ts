import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanSegmentFrame,
} from "@automovie/interface";

/** Minimal head/eye frame and landmark placement contract for orbital and eyelid construction. */
export interface IHumanEyePlacement {
  readonly frames: ReadonlyMap<string, IAutoMovieHumanSegmentFrame>;
  readonly point: (name: string) => AutoMovieVector3Tuple;
}
