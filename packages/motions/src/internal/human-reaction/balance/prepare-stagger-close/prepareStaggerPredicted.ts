import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * Prepare the extrapolated centre of mass over a swing one foot bears.
 *
 * It runs from the held centre of pressure as `e^(omega t)`.
 *
 * @param held The centre of pressure the weight shift left.
 * @param xi0 The extrapolated centre of mass at the swing's start.
 * @param w The pendulum's frequency, radians per second.
 * @returns The reader of the point at the seconds into the swing.
 */
export function prepareStaggerPredicted(
  held: IAutoMovieVector3,
  xi0: IAutoMovieVector3,
  w: number,
): (t: number) => IAutoMovieVector3 {
  const off: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(xi0, held);
  return (t: number): IAutoMovieVector3 =>
    AutoMovieEngineVector3.add(
      held,
      AutoMovieEngineVector3.scale(off, Math.exp(w * t)),
    );
}
