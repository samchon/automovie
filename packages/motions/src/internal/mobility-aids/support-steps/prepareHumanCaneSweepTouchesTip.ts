import {
  AutoMovieEngineKeyframeSearch,
  AutoMovieEngineMotionSampling,
} from "@automovie/engine";
import type { IHumanCaneSweepTouchesTouch } from "./IHumanCaneSweepTouchesTouch";
import type { IHumanCaneSweepTouchesTip } from "./IHumanCaneSweepTouchesTip";
import { HUMAN_CANE_SWEEP_TOUCHES_LIFT } from "./HUMAN_CANE_SWEEP_TOUCHES_LIFT";

/**
 * Prepare the tip at a second: resting on the first touch's place before it
 * and on the last's after it, and between two touches crossing on a
 * minimum-jerk share, lifted at most `LIFT` (two-point) or sliding on the
 * floor (constant contact).
 * Parameter touches: The touches in order.
 * Parameter wide: How far to either side the tip touches, metres.
 * Parameter twoPoint: Whether the tip lifts between touches.
 * Returns: The reader of the tip's lateral place and height, from the seconds
 * since the sweep's start.
 */
export function prepareHumanCaneSweepTouchesTip(
  touches: readonly IHumanCaneSweepTouchesTouch[],
  wide: number,
  twoPoint: boolean,
): (t: number) => IHumanCaneSweepTouchesTip {
  const marks: readonly IHumanCaneSweepTouchesMark[] = touches.map(
    (touch: IHumanCaneSweepTouchesTouch): IHumanCaneSweepTouchesMark => ({
      time: touch.time,
      sign: touch.side === "left" ? 1 : -1,
    }),
  );
  const first: number = marks[0]!.sign * wide;
  const last: number = marks.at(-1)!.sign * wide;
  const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  const next: (t: number) => number =
    AutoMovieEngineKeyframeSearch.prepareFirstAfter(
      marks.length,
      (index: number): number => marks[index]!.time,
    );
  return (t: number): IHumanCaneSweepTouchesTip => {
    const i: number = next(t);
    if (i === 0) return { lateral: first, height: 0 };
    if (i === marks.length) return { lateral: last, height: 0 };
    const a: IHumanCaneSweepTouchesMark = marks[i - 1]!;
    const b: IHumanCaneSweepTouchesMark = marks[i]!;
    const s: number = (t - a.time) / (b.time - a.time);
    return {
      lateral: (a.sign + (b.sign - a.sign) * share(s)) * wide,
      height: twoPoint ? HUMAN_CANE_SWEEP_TOUCHES_LIFT * Math.sin(Math.PI * s) : 0,
    };
  };
}

/**
 * A touch's second and the sign of its side, 1 for the left.
 */
interface IHumanCaneSweepTouchesMark {
  time: number;
  sign: number;
}
