import { AutoMovieEngineSwingTwistBasis } from "@automovie/engine";
import type { IAutoMovieSwivelArcs } from "@automovie/interface";

/**
 * A sinusoid's value at a parameter, degrees.
 *
 * @param f The sinusoid.
 *
 * @returns The reader of its value at a parameter, degrees.
 */
export function prepareHumanBendEnclosureAt(
  f: IAutoMovieSwivelArcs.ISinusoid,
): (angle: number) => number {
  const { a, b, c }: IAutoMovieSwivelArcs.ISinusoid = f;
  return (angle: number): number => {
    const turn: number = angle / AutoMovieEngineSwingTwistBasis.DEG;
    return a + b * Math.cos(turn) + c * Math.sin(turn);
  };
}
