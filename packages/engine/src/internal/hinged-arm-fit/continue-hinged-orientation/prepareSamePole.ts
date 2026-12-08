import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieEngineVector3 } from "../../../math/AutoMovieEngineVector3";

/**
 * A reader of whether a knee retains the requested bend hemisphere under the
 * ordinary hint degeneracy gate, by the target.
 */
export function prepareSamePole(
  root: IAutoMovieVector3,
  hint: IAutoMovieVector3,
): (point: IAutoMovieVector3) => (knee: IAutoMovieVector3) => boolean {
  const toHint: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(hint, root);
  return (
    point: IAutoMovieVector3,
  ): ((knee: IAutoMovieVector3) => boolean) => {
    const axis: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
      AutoMovieEngineVector3.subtract(point, root),
    );
    const across = (offset: IAutoMovieVector3): IAutoMovieVector3 =>
      AutoMovieEngineVector3.subtract(
        offset,
        AutoMovieEngineVector3.scale(
          axis,
          AutoMovieEngineVector3.dot(offset, axis),
        ),
      );
    const asked: IAutoMovieVector3 = across(toHint);
    if (AutoMovieEngineVector3.length(asked) < 1e-9) return (): boolean => true;
    return (knee: IAutoMovieVector3): boolean =>
      AutoMovieEngineVector3.dot(
        across(AutoMovieEngineVector3.subtract(knee, root)),
        asked,
      ) > 0;
  };
}
