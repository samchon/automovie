import type {
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedFrameDerived,
} from "@automovie/interface";

/**
 * Every frame of one rule that some frames are made of, however deep it lies, the inner one
 * before the outer one.
 */
export function innerFrames(
  frames: readonly IAutoMovieResolvedFrame[],
  rule: IAutoMovieResolvedFrameDerived["rule"]["type"],
): readonly IAutoMovieResolvedFrameDerived[] {
  return frames.flatMap((frame): readonly IAutoMovieResolvedFrameDerived[] =>
    frame.type === "derived"
      ? [
          ...innerFrames(frame.of, rule),
          ...(frame.rule.type === rule ? [frame] : []),
        ]
      : [],
  );
}
