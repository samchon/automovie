import {
  IAutoMovieKeyframe,
  IAutoMovieMotion,
  type IAutoMovieGaitCycle,
} from "@automovie/interface";

/**
 * Concatenate nonempty admitted same-skeleton clips in seconds. Durations
 * must be finite and positive. Later time-zero frames that coincide with the
 * preceding endpoint transfer their easing to that endpoint. Pose and
 * expression values remain borrowed.
 */
export function sequenceMotion(
  id: string,
  parts: IAutoMovieMotion[],
  loop: IAutoMovieMotion["loop"] = "none",
): IAutoMovieMotion {
  if (parts.length === 0) throw new Error("sequence parts must not be empty");

  const skeleton: string = parts[0]!.skeleton;
  for (const part of parts) {
    if (part.skeleton !== skeleton)
      throw new Error("sequence part skeletons must match");
    if (part.duration <= 0)
      throw new Error("sequence part duration must be positive");
    if (part.keyframes.length === 0)
      throw new Error("sequence parts must have keyframes");
  }

  const keyframes: IAutoMovieKeyframe[] = [];
  let offset: number = 0;
  for (let p: number = 0; p < parts.length; ++p) {
    const part: IAutoMovieMotion = parts[p]!;
    const end: number = offset + part.duration;
    // The running clock can overflow or stop advancing.
    if (end <= offset || end === Infinity)
      throw new RangeError(
        "The sequence clock cannot represent the part's duration.",
      );
    const preceding: IAutoMovieMotion | undefined = parts[p - 1];
    const hasSeam: boolean =
      preceding !== undefined &&
      preceding.keyframes.at(-1)?.time === preceding.duration;
    for (const k of part.keyframes) {
      const time: number = k.time + offset;
      const seam: IAutoMovieKeyframe | undefined = keyframes.at(-1);
      if (
        seam !== undefined &&
        k.time === 0 &&
        seam.time === offset &&
        hasSeam
      ) {
        // the kept seam keyframe carries the incoming part's first-segment
        // easing, sampleMotion eases each segment from its start (#1012)
        keyframes[keyframes.length - 1] = {
          ...seam,
          easing: k.easing,
          bezier: k.bezier,
        };
        continue;
      }
      if (seam !== undefined && time <= seam.time)
        throw new RangeError("The sequence clock cannot represent distinct keys.");
      keyframes.push({ ...k, time });
    }
    offset = end;
  }
  // A concatenation keeps a stride clock only when every part carries the
  // SAME cycle and each part spans whole cycles, then the phase runs
  // continuously across the seams (`phase(t) = (phaseAt + t) % period` holds
  // for the whole sequence). Any mismatch or partial cycle breaks the clock,
  // so it is honestly dropped rather than approximated.
  const first: IAutoMovieGaitCycle | null = parts[0]!.gaitCycle ?? null;
  const continuous: boolean =
    first !== null &&
    parts.every(
      (part: IAutoMovieMotion): boolean =>
        (part.gaitCycle ?? null) !== null &&
        part.gaitCycle!.period === first.period &&
        part.gaitCycle!.phaseAt === first.phaseAt &&
        Math.abs(
          part.duration / first.period -
            Math.round(part.duration / first.period),
        ) < 1e-9,
    );

  return {
    id,
    skeleton,
    duration: offset,
    loop,
    keyframes,
    gaitCycle: continuous && first !== null ? { ...first } : null,
  };
}
