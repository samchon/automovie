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
  const ago = second - (rule.type === "delayed" ? rule.seconds : 0);
  const then = clock?.(second, ago) ?? ago;
  const first: number = Math.max(begin, ...placersOf(frame).map(firstOf));
  const stands: boolean = then < first || (then === first && side === "left");
  return stands
    ? { second: first, side: "right", stands }
    : { second: then, side, stands };
}

/** Bodies that place a frame, without those of a frame that stays from another moment. */
function placersOf(frame: IAutoMovieResolvedFrame): readonly number[] {
  if (frame.type !== "derived") return frame.body < 0 ? [] : [frame.body];
  if (frame.rule.type === "held") return [];
  return [...frame.bodies, ...frame.of.flatMap(placersOf)];
}
