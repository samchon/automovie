import type {
  IAutoMovieMotionHumanConversation,
  IAutoMovieMotionHumanGaze,
} from "@automovie/interface";

import { PreparedHumanIntervals } from "../../perform/internal/PreparedHumanIntervals";

/*
 * The share of a film span in which the requests target a person's face. A
 * request ends at its release or the next request, whichever comes first. This
 * measures authored attention without modeling the layer's physical blend.
 * Parameter params: The gaze requests in chronological order and the span's start
 * and end in film seconds, the end greater than the start.
 * Returns: The share in [0, 1].
 */
export function conversationShare(
  params: IAutoMovieMotionHumanConversation.IShare,
): number {
  const { requests, from, to } = params;
  const start = (index: number): number => requests[index]!.from;
  // Start at the last cue at or before the window. It can still be active
  // at the opening edge, including when another cue shares its start.
  const first: number = Math.max(
    0,
    PreparedHumanIntervals.upperBound(requests.length, start, from) - 1,
  );
  const after: number = PreparedHumanIntervals.lowerBound(
    requests.length,
    start,
    to,
  );
  let on: number = 0;
  for (let i: number = first; i < after; ++i) {
    const r: IAutoMovieMotionHumanGaze.ILayer = requests[i]!;
    const a: number = Math.max(from, r.from);
    const b: number = Math.min(to, r.to ?? to, requests[i + 1]?.from ?? to);
    if (b > a && r.target.kind === "person") on += b - a;
  }
  return on / (to - from);
}
