import { AutoMovieCoreMotionSampling } from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
} from "@automovie/interface";

/**
 * Clear a free hanging arm outward as its ipsilateral thigh steps back into a
 * half kneel, returning smoothly to the entry angle once the knee settles and
 * again across the return step when rising.
 *
 * @param side The stepping leg's side whose free arm hangs beside the thigh.
 * @param entry The action's entry posture.
 * @param stepEnd The travel-clock second where the step-back phase ends.
 * @param settled The travel-clock second where the kneeling knee contacts the floor.
 * @param riseStart The travel-clock second where the return rise starts, or undefined when staying down.
 * @param duration The travel-clock end second.
 * @returns The arm clearance primitive, or undefined when the entry arm already clears the thigh.
 */
export function prepareKneelSwingArm(
  side: AutoMovieHumanSide,
  entry: IAutoMovieMotionHumanPosture,
  stepEnd: number,
  settled: number,
  riseStart: number | undefined,
  duration: number,
): IAutoMovieMotionHumanPrimitive | undefined {
  const bone: "leftUpperArm" | "rightUpperArm" = `${side}UpperArm`;
  const initial: readonly [number, number, number] = entry.joints[bone] ??
    [0, 0, 0];
  // An arm already raised forward or abducted wide clears the stepping thigh on its own.
  if (Math.abs(initial[0]) >= 35 || initial[1] >= 12) return undefined;
  const { share }: ReturnType<
    typeof AutoMovieCoreMotionSampling.prepareMinimumJerk
  > = AutoMovieCoreMotionSampling.prepareMinimumJerk();
  const clearDeg: number = 12 - initial[1];
  const channel: "leftArm" | "rightArm" = `${side}Arm`;

  function pulse(
    t: number,
    start: number,
    peakStart: number,
    peakEnd: number,
    end: number,
  ): number {
    if (t <= start || t >= end) return 0;
    if (t < peakStart)
      return share((t - start) / Math.max(1e-9, peakStart - start));
    if (t <= peakEnd) return 1;
    return 1 - share((t - peakEnd) / Math.max(1e-9, end - peakEnd));
  }

  const downPeakStart: number = stepEnd * 0.4;
  const downPeakEnd: number = stepEnd;
  const riseSpan: number = riseStart === undefined ? 0 : duration - riseStart;
  const upPeakStart: number = riseStart === undefined
    ? duration
    : riseStart + riseSpan * 0.35;
  const upPeakEnd: number = riseStart === undefined
    ? duration
    : riseStart + riseSpan * 0.7;

  return {
    channels: [channel],
    reads: [channel],
    start: 0,
    end: duration,
    write: (
      posture: IAutoMovieMotionHumanPosture,
      t: number,
    ): IAutoMovieMotionHumanPosture => {
      const weight: number =
        t < settled
          ? pulse(t, 0, downPeakStart, downPeakEnd, settled)
          : riseStart !== undefined && t > riseStart
            ? pulse(t, riseStart, upPeakStart, upPeakEnd, duration)
            : 0;
      if (weight <= 0) return posture;
      const current: readonly [number, number, number] = posture.joints[bone] ?? initial;
      return {
        ...posture,
        joints: {
          ...posture.joints,
          [bone]: [current[0], current[1] + clearDeg * weight, current[2]],
        },
      };
    },
  };
}
