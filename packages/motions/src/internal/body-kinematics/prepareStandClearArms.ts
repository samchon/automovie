import {
  AutoMovieEngineKinematics,
  AutoMovieEngineMath,
  AutoMovieEngineRomTolerance,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieAngleRange,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { readHumanBone } from "./readHumanBone";
import { prepareSinking } from "./prepare-stand-clear-arms/prepareSinking";
import type { ISinks } from "./prepare-stand-clear-arms/ISinks";

/**
 * The relaxed hanging arms of a body over the stance it actually stands in: the
 * quiet stance's relaxed arms (`standRelaxed`), each shoulder abducted further
 * by the least angle that leaves that hand's digits clear of the body in this
 * stance. The relaxed arm's rule is the least abduction that hangs the hand
 * beside the thigh with its digits clear; a stance whose thighs lie elsewhere
 * than the quiet stance's (a fighting stance's staggered feet, a wide stance)
 * moves the thigh under the hand, so the rule is read again on the thighs as
 * they stand. An arm already clear keeps the quiet abduction, so a stance near
 * the quiet one hangs its arms as every other stand does.
 * Parameter body: The body.
 * Returns: The two arms' and hands' clinical angles over the standing postures
 * the arms hang in, clear of every one (a stand's entry and settled stances,
 * the ends of its settle); their own arm and digit angles are replaced.
 * When the shoulder has no abduction range.
 */
export function prepareStandClearArms(
  body: IAutoMovieMotionHumanBody,
): (
  stances: readonly IAutoMovieMotionHumanPosture[],
) => Partial<
  Record<AutoMovieHumanoidBone, readonly [number, number, number]>
> {
  const quiet: Partial<
    Record<AutoMovieHumanoidBone, readonly [number, number, number]>
  > = body.relaxed;
  const sinking: ReturnType<typeof prepareSinking> = prepareSinking(body);
  const leftRange: IAutoMovieAngleRange | null | undefined =
    AutoMovieEngineKinematics.getConstraint(
      "leftUpperArm",
      readHumanBone(body, "leftUpperArm")?.constraint ?? null,
    )?.abduction;
  const rightRange: IAutoMovieAngleRange | null | undefined =
    AutoMovieEngineKinematics.getConstraint(
      "rightUpperArm",
      readHumanBone(body, "rightUpperArm")?.constraint ?? null,
    )?.abduction;

  // The least abduction, from the quiet one on, that hangs an arm clear of
  // every stance; none when the quiet one does.
  function clear(
    start: number,
    range: IAutoMovieAngleRange | null | undefined,
    sinks: (abduction: number) => boolean,
  ): number | undefined {
    if (!sinks(start)) return undefined;
    if (range === null || range === undefined)
      throw new Error("The shoulder has no abduction range to hang the arm in");
    // A quiet abduction already past the range's end hangs the arm at the end.
    if (range.max < start) return range.max;
    // The engine's bisection keeps the upper end, the first abduction found
    // clear, and reads neither end.
    return AutoMovieEngineMath.bracketedBisection(
      sinks,
      start,
      range.max,
      AutoMovieEngineRomTolerance,
    );
  }
  return (stances) => {
    const readers: readonly ISinks[] = stances.map(sinking);
    const left: number | undefined = clear(
      quiet.leftUpperArm![1],
      leftRange,
      (abduction: number): boolean =>
        readers.some((read: ISinks): boolean => read.left(abduction)),
    );
    const right: number | undefined = clear(
      quiet.rightUpperArm![1],
      rightRange,
      (abduction: number): boolean =>
        readers.some((read: ISinks): boolean => read.right(abduction)),
    );
    return {
      ...quiet,
      ...(left === undefined ? {} : { leftUpperArm: [0, left, 0] as const }),
      ...(right === undefined ? {} : { rightUpperArm: [0, right, 0] as const }),
    };
  };
}
