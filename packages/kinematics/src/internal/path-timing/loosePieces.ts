import type { ITimingPieces } from "./ITimingPieces";
import type { ITimingStretch } from "./ITimingStretch";
import type { ITimingTrack } from "./ITimingTrack";
import { forwardPieces } from "./forwardPieces";
import { limitedSpans } from "./limitedSpans";

/** A course of any duration that goes only forward, with the stretches in which it reaches or exceeds a limit. */
export function loosePieces(
  tracks: readonly ITimingTrack[],
  stretch: ITimingStretch,
  duration: number,
): ITimingPieces {
  const pieces: Pick<ITimingPieces, "times" | "coefficients"> = forwardPieces(
    stretch,
    duration,
  );
  return { ...pieces, limited: limitedSpans(pieces, tracks) };
}
