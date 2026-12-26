import type { IAutoMovieResolvedStaging } from "@automovie/interface";

import { addressKey } from "../staging-reading/addressKey";

/**
 * Prepare to name the moments of a staging so that another reading of it has the same names for them.
 *
 * A moment is named by its owner and its side. One at an offset has both from the moment that it
 * is counted from, and one at a share belongs to whoever asked for it first. So these are named
 * by the moments that they hang on, which always have smaller numbers. Only what is asked for is written.
 */
export function prepareMomentKey(
  { moments, durations }: Pick<IAutoMovieResolvedStaging, "moments" | "durations">,
): (moment: number) => string {
  const sides: (string | undefined)[] = [];
  const keys: (string | undefined)[] = [];
  const offsets: Map<number, IOffset[]> = new Map();
  for (const { from, to, least, most, statement } of durations)
    if (from < to && least === most && statement !== null && moments[to]!.between === null && moments[to]!.statement !== null) {
      const known: IOffset[] = offsets.get(to) ?? [];
      known.push({ from, seconds: least });
      offsets.set(to, known);
    }
  return keyOf;

  function keyOf(moment: number): string {
    const known: string | undefined = keys[moment];
    if (known !== undefined) return known;
    const key: string = write(moment);
    keys[moment] = key;
    return key;
  }

  function write(moment: number): string {
    const { between } = moments[moment]!;
    if (between !== null)
      return JSON.stringify([keyOf(between.from), keyOf(between.to), between.share]);
    // A moment has its owner and its side from the one before it when both have the same.
    const offset: IOffset | undefined = offsets.get(moment)?.filter(({ from }) => sideOf(from) === sideOf(moment)).pop();
    return offset === undefined ? sideOf(moment) : JSON.stringify([keyOf(offset.from), offset.seconds]);
  }

  function sideOf(moment: number): string {
    const known: string | undefined = sides[moment];
    if (known !== undefined) return known;
    const { statement, side } = moments[moment]!;
    const name: string = JSON.stringify([addressKey(statement), side]);
    sides[moment] = name;
    return name;
  }
}

/** How a moment hangs on an earlier one. */
interface IOffset {
  readonly from: number;
  readonly seconds: number;
}
