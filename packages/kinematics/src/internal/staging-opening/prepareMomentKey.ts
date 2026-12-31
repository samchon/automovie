import { AutoMovieGeometryTextDigest } from "@automovie/geometry";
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
    if (
      from < to &&
      least === most &&
      statement !== null &&
      moments[to]!.between === null &&
      moments[to]!.statement !== null
    ) {
      const known: IOffset[] = offsets.get(to) ?? [];
      known.push({ from, seconds: least });
      offsets.set(to, known);
    }
  return keyOf;

  function keyOf(moment: number): string {
    const known: string | undefined = keys[moment];
    if (known !== undefined) return known;
    // A child uses its parents' stable names, never their positions in this particular reading.
    // Finish each reachable parent once, even when many shares use the same pair.
    if (moments[moment]!.between === null && !offsets.has(moment)) {
      const side = sideOf(moment);
      keys[moment] = side;
      return side;
    }
    const stack = [moment];
    while (stack.length) {
      const at = stack.at(-1)!;
      const { between } = moments[at]!;
      const offset = between ? undefined : offsetOf(at);
      const from = between?.from ?? offset?.from;
      if (from !== undefined && keys[from] === undefined) {
        stack.push(from);
        continue;
      }
      if (between && keys[between.to] === undefined) {
        stack.push(between.to);
        continue;
      }
      if (!between && !offset) keys[at] = sideOf(at);
      else {
        const row = between
          ? ["between", keys[between.from], keys[between.to], between.share]
          : ["offset", keys[offset!.from], offset!.seconds];
        keys[at] = "moments:" + AutoMovieGeometryTextDigest.sha256(JSON.stringify(row));
      }
      stack.pop();
    }
    return keys[moment]!;
  }

  function offsetOf(moment: number): IOffset | undefined {
    const candidates = offsets.get(moment);
    if (candidates)
      for (let index = candidates.length - 1; index >= 0; --index)
        if (sideOf(candidates[index]!.from) === sideOf(moment))
          return candidates[index];
    return undefined;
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
