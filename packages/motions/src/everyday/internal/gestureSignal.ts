import { AutoMovieEngineMotionSampling } from "@automovie/engine";

/*
 * The signals a gesture's stroke rides, each a function of the stroke's share
 * in [0, 1] that starts at rest: a windowed oscillation for the repeated
 * strokes, a single rise and fall, and a rise held to the end.
 */
export namespace gestureSignal {
  /*
   * A periodic stroke signal that starts and ends at rest: `sin(2 pi n u)`
   * under a window easing in over the first and out over the last 15 % of the
   * stroke, so the hand leaves and rejoins its held goal smoothly.
   * Parameter cycles: Cycles.
   * Returns: For a stroke share, the signal in [-1, 1]; 0 at and outside the
   * stroke's ends.
   */
  export function prepareOscillation(cycles: number): (u: number) => number {
    const turn: number = 2 * Math.PI * cycles;
    const { share }: ReturnType<
      typeof AutoMovieEngineMotionSampling.prepareMinimumJerk
    > = AutoMovieEngineMotionSampling.prepareMinimumJerk();
    return (u: number): number => {
      if (u <= 0 || u >= 1) return 0;
      return Math.sin(turn * u) * Math.min(share(u / 0.15), share((1 - u) / 0.15));
    };
  }

  /*
   * A single rise and fall over the stroke, `sin^2(pi u)`.
   * Parameter u: Stroke share.
   * Returns: The signal in [0, 1]; 0 at and outside the stroke's ends.
   */
  export function bump(u: number): number {
    return u > 0 && u < 1 ? Math.sin(Math.PI * u) ** 2 : 0;
  }

  /*
   * A rise held to the end, for a push: minimum-jerk over the first 60 % of the
   * stroke.
   * Returns: For a stroke share, the signal in [0, 1]; 1 from 60 % of the
   * stroke on.
   */
  export function prepareRise(): (u: number) => number {
    const { share }: ReturnType<
      typeof AutoMovieEngineMotionSampling.prepareMinimumJerk
    > = AutoMovieEngineMotionSampling.prepareMinimumJerk();
    return (u: number): number => share(u / 0.6);
  }
}
