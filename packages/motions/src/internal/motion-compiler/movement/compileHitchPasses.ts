import type { IAutoMovieMotionMovementHitch } from "@automovie/interface";

/** Time a paced hitch's passes one after another from its start. */
export function compileHitchPasses(
  paced: IAutoMovieMotionMovementHitch.IPaced,
): IAutoMovieMotionMovementHitch {
  const { start, pass, passes, ...rope } = paced;
  return {
    type: "hitch",
    ...rope,
    passes: passes.map(
      (step, index: number): IAutoMovieMotionMovementHitch.IPass => ({
        ...step,
        start: start + index * pass,
        end: start + (index + 1) * pass,
      }),
    ),
  };
}
