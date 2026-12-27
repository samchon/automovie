import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedStaging,
} from "@automovie/interface";

import { cutSeconds } from "../least-work/cutSeconds";
import { prepareWayCurves } from "../least-work/prepareWayCurves";
import type { IRollingPair } from "./IRollingPair";

/**
 * List both ends of a time and the seconds between them at which one side of a pair does not
 * move smoothly against the other, rising, or say why that is not known.
 */
export function rollingCuts(
  staging: IAutoMovieResolvedStaging,
  pieces: readonly IAutoMovieResolvedPieces[],
  { flat, round }: Pick<IRollingPair, "flat" | "round">,
  interval: IAutoMovieMotionInterval,
): readonly number[] | string {
  if (interval.end <= interval.start) return [interval.start];
  const seams: readonly number[] = cutSeconds(
    [],
    interval,
    pieces.flatMap((piece): number[] => [
      piece.interval.start,
      piece.interval.end,
    ]),
  );
  const curvesOver: ReturnType<typeof prepareWayCurves> = prepareWayCurves(
    staging,
    pieces,
    [flat, round],
  );
  const cuts: number[] = [seams[0]!];
  for (let index: number = 1; index < seams.length; ++index) {
    const part: IAutoMovieMotionInterval = {
      start: seams[index - 1]!,
      end: seams[index]!,
    };
    const curves = curvesOver(null, part);
    if (typeof curves === "string") return curves;
    const seconds = cutSeconds(curves, part, []);
    for (let i = 1; i < seconds.length; ++i) cuts.push(seconds[i]!);
  }
  return cuts;
}
