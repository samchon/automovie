import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieCoreVector3 } from "../../../math/algebra/AutoMovieCoreVector3";

/**
 * A reader of whether a knee retains the requested bend hemisphere under the
 * ordinary hint degeneracy gate, by the target.
 */
export function prepareSamePole(
  root: IAutoMovieVector3,
  hint: IAutoMovieVector3,
): (point: IAutoMovieVector3) => (knee: IAutoMovieVector3) => boolean {
  const toHint: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(hint, root);
  return (
    point: IAutoMovieVector3,
  ): ((knee: IAutoMovieVector3) => boolean) => {
    const axis: IAutoMovieVector3 = AutoMovieCoreVector3.normalize(
      AutoMovieCoreVector3.subtract(point, root),
    );
    const across = (offset: IAutoMovieVector3): IAutoMovieVector3 =>
      AutoMovieCoreVector3.subtract(
        offset,
        AutoMovieCoreVector3.scale(
          axis,
          AutoMovieCoreVector3.dot(offset, axis),
        ),
      );
    const asked: IAutoMovieVector3 = across(toHint);
    if (AutoMovieCoreVector3.length(asked) < 1e-9) return (): boolean => true;
    return (knee: IAutoMovieVector3): boolean =>
      AutoMovieCoreVector3.dot(
        across(AutoMovieCoreVector3.subtract(knee, root)),
        asked,
      ) > 0;
  };
}
