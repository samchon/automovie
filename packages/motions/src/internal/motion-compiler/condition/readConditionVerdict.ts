import type { IAutoMovieMotionConditionVerdict } from "@automovie/interface";

/**
 * Put breaches in film order and name the stretches between them, where the
 * condition holds in full.
 */
export function readConditionVerdict(
  { from, to }: IAutoMovieMotionConditionVerdict.IInterval,
  breaches: readonly IAutoMovieMotionConditionVerdict.IBreach[],
): IAutoMovieMotionConditionVerdict {
  const ordered: IAutoMovieMotionConditionVerdict.IBreach[] = [
    ...breaches,
  ].sort(
    (
      a: IAutoMovieMotionConditionVerdict.IBreach,
      b: IAutoMovieMotionConditionVerdict.IBreach,
    ): number => a.from - b.from,
  );
  const holds: IAutoMovieMotionConditionVerdict.IInterval[] = [];
  let clear: number | undefined = undefined;
  for (const breach of ordered) {
    if (breach.from > (clear ?? from))
      holds.push({ from: clear ?? from, to: breach.from });
    clear = Math.max(clear ?? from, breach.to);
  }
  if (clear === undefined || clear < to) holds.push({ from: clear ?? from, to });
  return { holds, breaches: ordered };
}
