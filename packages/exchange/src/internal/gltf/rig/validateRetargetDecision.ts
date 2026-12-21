import type {
  IAutoMovieExternalMotionRetargetDecision,
  IAutoMovieExternalMotionRetargetHandoff,
} from "@automovie/interface";

/** Require a named destination and a finite positive translation multiplier. */
export function validateRetargetDecision(
  decision: IAutoMovieExternalMotionRetargetDecision,
): Pick<
  IAutoMovieExternalMotionRetargetHandoff,
  "target" | "translationScale"
> {
  if (decision.target.trim().length === 0)
    throw new Error("External motion target identity must be non-blank.");
  const validScale: boolean =
    decision.translationScale > 0 && decision.translationScale < Infinity;
  if (!validScale)
    throw new Error(
      `External motion translationScale must be positive and finite, but was ${decision.translationScale}.`,
    );
  return {
    target: decision.target,
    translationScale: decision.translationScale,
  };
}
