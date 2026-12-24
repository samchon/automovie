import type { AutoMovieKinematicsMassMovement } from "../../services/AutoMovieKinematicsMassMovement";
import type { IMassSpan } from "./IMassSpan";

/** Find the slide that goes on in the middle of a span, because a cut may stand beside its end by rounding. */
export function findSlide(
  slid: readonly AutoMovieKinematicsMassMovement.ISlide[],
  { begin, end }: Pick<IMassSpan, "begin" | "end">,
): AutoMovieKinematicsMassMovement.ISlide | undefined {
  const middle: number = (begin + end) / 2;
  return slid.find(
    ({ interval }) => interval.start <= middle && middle <= interval.end,
  );
}
