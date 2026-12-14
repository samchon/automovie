import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareMotionTrajectoryRotationCurve } from "../rotation/prepareMotionTrajectoryRotationCurve";
import { turnMotionTrajectoryQuaternion } from "../rotation/turnMotionTrajectoryQuaternion";
import type { IMotionTrajectoryDenseStep } from "./IMotionTrajectoryDenseStep";
import type { IMotionTrajectoryIntervalResult } from "./IMotionTrajectoryIntervalResult";

/** Project accepted dense rotation coefficients at a located time. */
export function prepareDenseMotionTrajectoryQuaternion(
  steps: readonly IMotionTrajectoryDenseStep[],
  end: IAutoMovieQuaternion | null,
): (
  located: IMotionTrajectoryIntervalResult | undefined,
) => IAutoMovieQuaternion | null {
  const turns: readonly ((u: number) => IAutoMovieQuaternion | null)[] =
    steps.map(
      (
        step: IMotionTrajectoryDenseStep,
      ): ((u: number) => IAutoMovieQuaternion | null) => {
        const q: IAutoMovieQuaternion | null = step.q;
        if (q === null) return (): null => null;
        const curve: (u: number) => IAutoMovieVector3 =
          prepareMotionTrajectoryRotationCurve(step.turns);
        return (u: number): IAutoMovieQuaternion | null =>
          turnMotionTrajectoryQuaternion(q, curve(u));
      },
    );
  return (
    located: IMotionTrajectoryIntervalResult | undefined,
  ): IAutoMovieQuaternion | null =>
    located === undefined ? end : turns[located.index]!(located.u);
}
