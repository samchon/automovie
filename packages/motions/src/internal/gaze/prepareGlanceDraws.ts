import type {
  IAutoMovieMotionHumanConversation,
  IAutoMovieRandom,
} from "@automovie/interface";

import type { IGlanceDraws } from "./IGlanceDraws";

/**
 * A turn's draws: an anchored turn's from streams of its own, the others' in
 * order from the participant's stream.
 */
export function prepareGlanceDraws(
  random: IAutoMovieRandom,
  subject: string,
  turn: IAutoMovieMotionHumanConversation.ITurn,
): IGlanceDraws {
  if (turn.anchor === undefined) {
    const next = (_index: number, drawn: number): number => random.float(drawn);
    return { duration: next, direction: next, side: next, taken: 1 };
  }
  const stream: IAutoMovieRandom = random.stream(
    "conversation.gaze",
    subject,
    turn.anchor,
  );
  const duration: IAutoMovieRandom = stream.stream("duration");
  const direction: IAutoMovieRandom = stream.stream("direction");
  const side: IAutoMovieRandom = stream.stream("side");
  return {
    duration: (index: number): number => duration.float(index),
    direction: (index: number): number => direction.float(index),
    side: (index: number): number => side.float(index),
    taken: 0,
  };
}
