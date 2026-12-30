import type {
  AutoMovieCompilerSide,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedFrameDerived,
} from "@automovie/interface";

import type { AutoMovieKinematicsFrameReading } from "../../services/AutoMovieKinematicsFrameReading";

/**
 * Tell when a frame with a delay is read.
 *
 * Before all bodies that place it have begun, it stands where the last of them began.
 *
 * @param second Second at which the delayed frame is asked.
 * @param begin First second of the movement.
 * @param firstOf Gives the first second of a body.
 */
export function delayedSecond(
  frame: IAutoMovieResolvedFrameDerived,
  second: number,
  side: AutoMovieCompilerSide,
  begin: number,
  firstOf: (body: number) => number,
  clock?: (second: number, ago: number) => number,
): AutoMovieKinematicsFrameReading.IDelayed {
  const { rule } = frame;
  if (rule.type !== "delayed")
    return { second, side, stands: false };
  const ago = second - rule.seconds;
  const then = clock?.(second, ago) ?? ago;
  const first: number = firstPlacement(frame, begin, firstOf);
  const stands: boolean = then < first || (then === first && side === "left");
  return stands
    ? { second: first, side: "right", stands }
    : { second: then, side, stands };
}

/** The first instant all placers exist. Held frames keep a different moment. */
function firstPlacement(
  frame: IAutoMovieResolvedFrame,
  begin: number,
  firstOf: (body: number) => number,
): number {
  if (frame.type !== "derived") return frame.body < 0 ? begin : Math.max(begin, firstOf(frame.body));
  if (frame.rule.type === "held") return begin;
  let first = begin;
  for (const body of frame.bodies) first = Math.max(first, firstOf(body));
  for (const child of frame.of) first = firstPlacement(child, first, firstOf);
  return first;
}
