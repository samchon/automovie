import type { IAutoMovieResolvedSpan } from "@automovie/interface";

import type { ITarget } from "../target-solving/ITarget";

/**
 * Whether the only solved second of a span is the one at which it misses most.
 *
 * No declared pose stands there, so the second may move as the correction improves.
 *
 * @param targets Declared poses.
 */
export function isUnstated(
  { seconds, worst, statements }: Pick<IAutoMovieResolvedSpan, "seconds" | "worst" | "statements">,
  targets: readonly Pick<ITarget, "second" | "statements">[],
): boolean {
  return seconds.length === 1 && seconds[0] === worst &&
    !targets.some((target) => target.second === worst && target.statements.some((
      number,
    ) => statements.includes(number)));
}
