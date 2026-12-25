import type {
  AutoMovieCompilerSide,
  IAutoMovieCompilerQueryContext,
  IAutoMovieShotPath,
} from "@automovie/interface";

import type { IKeySegment } from "./IKeySegment";
import { prepareKeyTrack } from "./prepareKeyTrack";

/**
 * Read the distance along a rail at a film second.
 *
 * The keys are bound on the film clock, so that every reader of one film second
 * finds itself on the same side of each key.
 *
 * @param origin Film second at which the shot clock reads zero.
 * @returns Null when the keys are negative or do not increase. The reader gives
 *   null outside the keys unless they hold.
 */
export function railTrack(
  input: IAutoMovieCompilerQueryContext.IData<Pick<IAutoMovieShotPath, "keys" | "outside">>,
  origin: number,
): { readonly times: readonly number[]; readonly distance: (
  second: number,
  side?: AutoMovieCompilerSide,
) => number | null
} | null {
  const { keys, outside } = input;
  if (keys.some(({ seconds }): boolean => seconds < 0)) return null;
  const times: number[] = keys.map(({ seconds }): number => origin + seconds);
  const track: ReturnType<typeof prepareKeyTrack> = prepareKeyTrack(
    keys.map((key, i) => ({ ...key, seconds: times[i]! })),
  );
  if (!track) return null;
  return { times, distance: (second, side): number | null => {
    if (
      outside !== "hold" && (second < times[0]! || second > times[times.length - 1]!)
    )
      return null;
    const { from, to, share }: IKeySegment = track(second, side);
    const start: number = keys[from]!.distance;
    return start + (keys[to]!.distance - start) * share;
  } };
}
