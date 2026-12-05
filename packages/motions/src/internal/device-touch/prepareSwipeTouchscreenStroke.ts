import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionClock,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanTimingTransport } from "../partner-contact/humanTimingTransport";
import { motionClockPhrase } from "../staged-motion/partner-sequences/motionClockPhrase";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import type { ISwipeTouchscreenStroke } from "./ISwipeTouchscreenStroke";
import type { ISwipeTouchscreenStrokeProps } from "./ISwipeTouchscreenStrokeProps";

/**
 * Prepare the touchscreen stroke's clock and its straight path. The hand
 * approaches from rest, presses along the screen and withdraws to rest. Those
 * phases remain distinct at the action's actual film time.
 * Parameter props: The entry, authored stroke points and chosen timing.
 * Returns: The phrase's clock, the contact's endpoints in local seconds and
 * the point of the stroke at a ratio.
 * If the film clock cannot distinguish the three phases.
 */
export function prepareSwipeTouchscreenStroke(
  props: ISwipeTouchscreenStrokeProps,
): ISwipeTouchscreenStroke {
  const {
    first,
    last,
    rest,
    duration,
    start,
    tempo,
  }: ISwipeTouchscreenStrokeProps = props;
  function travel(point: IAutoMovieVector3): number {
    return (
      tempo *
      humanTimingTransport(AutoMovieEngineVector3.distance(point, rest))
    );
  }
  const clock: IAutoMovieMotionClock = motionClockPhrase({
    prepare: travel(first),
    attack: (tempo * duration) / 2,
    follow: (tempo * duration) / 2,
    retract: travel(last),
  });
  const touchIn: number = clock.time("strokeStart");
  const touchOut: number = clock.time("strokeEnd");
  function moves(from: string, to: string): boolean {
    const a: number = start + clock.time(from);
    const b: number = start + clock.time(to);
    const middle: number = a + (b - a) / 2;
    const ratio: number = clock.ratio(from, to)(middle - start);
    return a < middle && middle < b && 0 < ratio && ratio < 1;
  }
  if (
    !moves("start", "ready") ||
    !moves("strokeStart", "strokeEnd") ||
    !moves("relax", "end") ||
    touchOut / clock.end >= 1 - TOUCH_END_SHARE_SLACK
  )
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "duration",
      value: duration,
      reason:
        "the clock must distinguish reach, screen contact and complete withdrawal",
      fix: "choose a contact duration that preserves the reach and withdrawal on the film clock",
    });
  return {
    clock,
    touchIn,
    touchOut,
    point: AutoMovieEngineVector3.prepareLerp(first, last),
  };
}

/** Keep a normalized withdrawal interval beyond the last touch. */
const TOUCH_END_SHARE_SLACK: number = 1e-9;
