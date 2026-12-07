import type { IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieEngineVector3 } from "@automovie/engine";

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
  const from: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(a, pivot);
  const to: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(b, pivot);
  const angle: number = Math.acos(
    Math.max(
      -1,
      Math.min(
        1,
        AutoMovieEngineVector3.dot(from, to) /
          (AutoMovieEngineVector3.length(from) *
            AutoMovieEngineVector3.length(to)),
      ),
    ),
  );
  if (angle < 1e-6) return (_u: number): IAutoMovieVector3 => a;
  const sine: number = Math.sin(angle);
  return (u: number): IAutoMovieVector3 =>
    AutoMovieEngineVector3.add(
      pivot,
      AutoMovieEngineVector3.add(
        AutoMovieEngineVector3.scale(from, Math.sin((1 - u) * angle) / sine),
        AutoMovieEngineVector3.scale(to, Math.sin(u * angle) / sine),
      ),
    );
}
