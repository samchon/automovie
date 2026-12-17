import type { IAutoMovieGait, IAutoMovieTransform } from "@automovie/interface";

import { of } from "../../rigid-transforms/transform/of";
import { identity } from "../../rotation/quaternion/identity";
import { positiveModulo } from "../../scalar-arithmetic/scalarArithmetic/positiveModulo";

/** Prepare a gait's root bob by cycle seconds, null when it declares none. */
export function prepareGaitRoot(
  gait: IAutoMovieGait,
): (t: number) => IAutoMovieTransform | null {
  if (gait.rootBob === undefined) return (): null => null;
  const { period }: IAutoMovieGait = gait;
  const { phase, center, amplitude }: NonNullable<IAutoMovieGait["rootBob"]> =
    gait.rootBob;
  return (t: number): IAutoMovieTransform => {
    const cycle: number = positiveModulo(t / period + phase, 1);
    return of(
      {
        x: 0,
        y: center + amplitude * Math.sin(cycle * Math.PI * 2),
        z: 0,
      },
      identity(),
    );
  };
}
