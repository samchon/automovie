import type { AutoMovieKinematicsMassMovement } from "../../services/AutoMovieKinematicsMassMovement";
import { holdsAt } from "../staged-motion/holdsAt";
import type { IMassSpan } from "./IMassSpan";

/** Find the slide that goes on in the middle of a span, because a cut may stand beside its end by rounding. */
export function findSlide(
  slid: readonly AutoMovieKinematicsMassMovement.ISlide[],
  { begin, end, side }: IMassSpan,
): AutoMovieKinematicsMassMovement.ISlide | undefined {
  if (begin === end && side !== undefined)
    return slid.find(({ interval }) => holdsAt(interval, begin, side));
  const middle: number = begin + (end - begin) / 2;
  if (begin < end && (middle === begin || middle === end))
    return slid.find(({ interval }) => holdsAt(interval, middle, middle === end ? "left" : "right"));
  return slid.find(
    ({ interval }) => interval.start <= middle && middle <= interval.end,
  );
}
