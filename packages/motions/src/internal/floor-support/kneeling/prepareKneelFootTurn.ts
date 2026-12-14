import { AutoMovieCoreVector3 } from "@automovie/core";
import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * A root's circular path about a pivot from one place to another, as the hips
 * turn about the knees when the body sits back on its heels.
 * Parameter pivot: The pivot, world metres.
 * Parameter a: The root at progress 0.
 * Parameter b: The root at progress 1.
 * Returns: The root at a progress in [0, 1].
 */
export function prepareKneelFootTurn(
  pivot: IAutoMovieVector3,
  a: IAutoMovieVector3,
  b: IAutoMovieVector3,
): (u: number) => IAutoMovieVector3 {
  const from: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(a, pivot);
  const to: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(b, pivot);
  const angle: number = Math.acos(
    Math.max(
      -1,
      Math.min(
        1,
        AutoMovieCoreVector3.dot(from, to) /
          (AutoMovieCoreVector3.length(from) *
            AutoMovieCoreVector3.length(to)),
      ),
    ),
  );
  if (angle < 1e-6) return (_u: number): IAutoMovieVector3 => a;
  const sine: number = Math.sin(angle);
  return (u: number): IAutoMovieVector3 =>
    AutoMovieCoreVector3.add(
      pivot,
      AutoMovieCoreVector3.add(
        AutoMovieCoreVector3.scale(from, Math.sin((1 - u) * angle) / sine),
        AutoMovieCoreVector3.scale(to, Math.sin(u * angle) / sine),
      ),
    );
}
