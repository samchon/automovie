import type { IAutoMovieResolvedStaging } from "@automovie/interface";

import { addressKey } from "../staging-reading/addressKey";

/**
 * Name every moment of a staging so that another reading of it has the same name for it.
 *
 * A moment is named by its owner and its side. One at an offset has both from the moment that it
 * is counted from, and one at a share belongs to whoever asked for it first. So these are named
 * by the moments that they hang on, which always have smaller numbers.
 */
export function momentKeys(
  { moments, durations }: Pick<IAutoMovieResolvedStaging, "moments" | "durations">,
): readonly string[] {
  const sides: readonly string[] = moments.map(({ statement, side }) =>
    JSON.stringify([addressKey(statement), side]),
  );
  const offsets: Map<number, IOffset> = new Map();
  for (const { from, to, least, most, statement } of durations)
    if (
      from < to &&
      least === most &&
      statement !== null &&
      moments[to]!.between === null &&
      isOffset(from, to)
    )
      offsets.set(to, { from, seconds: least });
  const keys: string[] = [];
  for (const [moment, { between }] of moments.entries()) {
    const offset: IOffset | undefined = offsets.get(moment);
    if (between !== null)
      keys.push(JSON.stringify([keys[between.from], keys[between.to], between.share]));
    else keys.push(offset === undefined ? sides[moment]! : JSON.stringify([keys[offset.from], offset.seconds]));
  }
  return keys;

  /** Whether a moment has its owner and its side from the one before it. */
  function isOffset(from: number, to: number): boolean {
    return moments[to]!.statement !== null && sides[from] === sides[to];
  }
}

/** How a moment hangs on an earlier one. */
interface IOffset {
  readonly from: number;
  readonly seconds: number;
}
