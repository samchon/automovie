import type { IAutoMovieMotionStride } from "@automovie/interface";

import { AutoMovieCoreKeyframeSearch } from "../../math/optimization/AutoMovieCoreKeyframeSearch";
import type { AutoMovieCoreMotionSampling } from "../../motion/interpolation/AutoMovieCoreMotionSampling";
import { prepareMinimumJerk } from "../keyframes/motion-sampling/prepareMinimumJerk";
import { wrapDegrees } from "../scalar-arithmetic/scalarArithmetic/wrapDegrees";
import type { IFrame } from "./IFrame";

/**
 * The foot at a second inside the window: planted in the last stance that has
 * started, or swinging from it to the next.
 */
export function prepareSample(
  props: IFrame,
  stances: readonly IAutoMovieMotionStride.IStance[],
): (t: number) => IAutoMovieMotionStride.IFoot {
  const jerk: AutoMovieCoreMotionSampling.IMinimumJerk =
    prepareMinimumJerk();
  const { lift }: IFrame = props;
  const feet = stances.map((stance, index) => {
    const next = stances[index + 1];
    return {
      stance,
      swing: next === undefined
        ? null
        : {
            span: next.start - stance.end,
            x: next.position.x - stance.position.x,
            y: next.position.y - stance.position.y,
            z: next.position.z - stance.position.z,
            turn: wrapDegrees(next.heading - stance.heading),
          },
    };
  });
  const firstAfter: (t: number) => number =
    AutoMovieCoreKeyframeSearch.prepareFirstAfter(
      stances.length,
      (index: number): number => stances[index]!.start,
    );
  return (t: number): IAutoMovieMotionStride.IFoot => {
    // At a shared touchdown, use the latest authored stance.
    const k: number = Math.max(0, firstAfter(t) - 1);
    const { stance: from, swing } = feet[k]!;
    if (t < from.end || swing === null)
      return {
        position: { ...from.position },
        heading: from.heading,
        planted: true,
        stance: k,
        swing: 0,
      };
    const u: number = (t - from.end) / swing.span;
    const s: number = jerk.share(u);
    return {
      position: {
        x: from.position.x + swing.x * s,
        y:
          from.position.y +
          swing.y * s +
          lift * Math.sin(Math.PI * u),
        z: from.position.z + swing.z * s,
      },
      heading: from.heading + swing.turn * s,
      planted: false,
      stance: k,
      swing: u,
    };
  };
}
