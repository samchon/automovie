import {
  AutoMovieEngineKeyframeSearch,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { prepareMotionIntervalProgress } from "../internal/motionIntervalProgress";
import type { IClimbStairsPrintsMove } from "./climbStairsPrints";

/*
 * The pelvis's path.
 * Parameter stance: The root before the climb and after each step.
 * Parameter moves: The steps in order.
 * Parameter duration: The climb's seconds.
 * Returns: The root at a second.
 */
export function prepareClimbStairsPelvis(
  stance: readonly IAutoMovieVector3[],
  moves: readonly Pick<IClimbStairsPrintsMove, "start" | "end">[],
  duration: number,
): (t: number) => IAutoMovieVector3 {
  const last: IAutoMovieVector3 = stance.at(-1)!;
  const steps: readonly IStep[] = moves.map(
    (
      { start, end }: Pick<IClimbStairsPrintsMove, "start" | "end">,
      i: number,
    ): IStep => {
      const from: IAutoMovieVector3 = stance[i]!;
      const to: IAutoMovieVector3 = stance[i + 1]!;
      const next: Pick<IClimbStairsPrintsMove, "end"> | undefined =
        moves[i + 1];
      const arrival: number =
        next === undefined ? duration : (end + next.end) / 2;
      return {
        contact: end,
        height: prepareHeight(
          from.y,
          to.y - from.y,
          prepareMotionIntervalProgress(start, end),
        ),
        end: arrival,
        place: preparePlace(
          ((i === 0 ? 0 : moves[i - 1]!.end) + end) / 2,
          arrival,
          AutoMovieEngineVector3.prepareLerp(from, to),
        ),
      };
    },
  );
  const rising: (t: number) => number =
    AutoMovieEngineKeyframeSearch.prepareFirstAfter(
      steps.length,
      (index: number): number => steps[index]!.contact,
    );
  const travelling: (t: number) => number =
    AutoMovieEngineKeyframeSearch.prepareFirstAfter(
      steps.length,
      (index: number): number => steps[index]!.end,
    );
  return (t: number): IAutoMovieVector3 => {
    const y: number = steps[rising(t)]?.height(t) ?? last.y;
    const point: IAutoMovieVector3 = steps[travelling(t)]?.place(t) ?? {
      ...last,
    };
    point.y = y;
    return point;
  };
}

/*
 * The pelvis's height over a step.
 */
function prepareHeight(
  from: number,
  rise: number,
  lift: (t: number) => number,
): (t: number) => number {
  return (t: number): number => from + rise * lift(t);
}

/*
 * The pelvis's place over a step.
 */
function preparePlace(
  start: number,
  end: number,
  position: (ratio: number) => IAutoMovieVector3,
): (t: number) => IAutoMovieVector3 {
  const span: number = end - start;
  const ease: (u: number) => number =
    AutoMovieEngineMotionSampling.prepareMinimumJerk().share;
  return (t: number): IAutoMovieVector3 =>
    position(ease(Math.min(1, Math.max(0, (t - start) / span))));
}

/*
 * A step of the pelvis: its height to the tread contact, its place to the
 * middle of this contact and the next.
 */
interface IStep {
  contact: number;
  height: (t: number) => number;
  end: number;
  place: (t: number) => IAutoMovieVector3;
}
