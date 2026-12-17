import { AutoMovieCoreKeyframeSearch } from "../../math/optimization/AutoMovieCoreKeyframeSearch";
import type { AutoMovieCoreMotionPlantedSpring } from "../../motion/retarget/AutoMovieCoreMotionPlantedSpring";
import { advance } from "./advance";

/** Read the piecewise-constant acceleration through the last admitted sample. */
export function preparePlantedSpringSwing(
  length: number,
  samples: readonly AutoMovieCoreMotionPlantedSpring.ISample[],
): AutoMovieCoreMotionPlantedSpring.ISwing {
  const last: AutoMovieCoreMotionPlantedSpring.ISample = samples[samples.length -
    1]!;
  const segment: (t: number) => number = AutoMovieCoreKeyframeSearch.prepareSegment(
    samples.length,
    (i: number): number => samples[i]!.time,
    "next",
  );
  return {
    length,
    samples,
    end: last.time,
    at: (t: number): AutoMovieCoreMotionPlantedSpring.ISample =>
      t <= 0
        ? samples[0]!
        : t >= last.time
          ? last
          : advance(samples[segment(t)]!, t),
  };
}
