import type { IAutoMovieMotionHumanBearing } from "@automovie/interface";

import type { IWindow } from "./IWindow";
import { prepareHeld } from "./prepareHeld";

/**
 * Prepare how far a bearer's hands are in their hold at a second.
 */
export function prepareWeight(
  props: IAutoMovieMotionHumanBearing.ICouple<string>,
  at: IWindow,
  end: number,
): (t: number) => number {
  const { phases } = props;
  const reach: string = props.reach ?? props.start;
  const back: string = props.back ?? props.end;
  const held: (t: number) => boolean = prepareHeld(at, end);
  const returns: boolean = at.back > at.end;
  const taking: (t: number) => number = phases.ratio(reach, props.start);
  const giving: (t: number) => number = phases.ratio(props.end, back);
  return (t: number): number =>
    !held(t)
      ? 0
      : t < at.start
        ? taking(t)
        : t < at.end || !returns
          ? 1
          : 1 - giving(t);
}
