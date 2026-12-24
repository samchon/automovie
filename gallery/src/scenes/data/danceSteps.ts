import type { AutoMovieHumanSide } from "@automovie/interface";
import type { AutoMovieMotionHumanWorkout } from "@automovie/motions";

/**
 * A pattern of steps repeated for a number of beats, with `dance`.
 *
 * @param pattern The stepping foot and where it lands from its own mark, metres to the
 *   dancer's left and ahead.
 * @param count The beats.
 * @returns One step for every beat.
 */
export function danceSteps(
  pattern: readonly (readonly [AutoMovieHumanSide, number, number])[],
  count: number,
): readonly [AutoMovieMotionHumanWorkout.IStep, ...AutoMovieMotionHumanWorkout.IStep[]] {
  const step = (index: number): AutoMovieMotionHumanWorkout.IStep => {
    const [side, left, ahead] = pattern[index % pattern.length]!;
    return {
      leave: `leave${index + 1}`,
      time: `beat${index + 1}`,
      side,
      target: {
        type: "proportional",
        of: { type: "site", site: side === "left" ? "soleLeft" : "soleRight" },
        axes: "heading",
        x: { metres: left },
        z: { metres: ahead },
      },
    };
  };
  return [step(0), ...Array.from({ length: count - 1 }, (_, index) => step(index + 1))];
}
